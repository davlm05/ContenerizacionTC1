import express, { Request, Response, NextFunction } from 'express';
import { requireAuth, requireRole, AuthenticatedRequest } from './middleware/auth';
import dotenv from 'dotenv';
import {
  isReady,
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  isValidUUID,
  UserFilters,
  pool,
} from './db';

dotenv.config();

const app = express();
const port = parseInt(process.env.PORT || '8080', 10);

app.use(express.json());

app.use((req: Request, res: Response, next: NextFunction) => {
  res.on('finish', () => {
    console.log(`[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode}`);
  });
  next();
});

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && 'status' in err && (err as { status: number }).status === 400) {
    return res.status(400).json({ error: 'Cuerpo JSON malformado o inválido' });
  }
  next(err);
});


app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});


app.get('/ready', async (_req: Request, res: Response) => {
  const ready = await isReady();

  if (ready) {
    res.status(200).json({ status: 'ready', database: 'connected' });
  } else {
    res.status(503).json({ status: 'unavailable', database: 'disconnected' });
  }
});


app.post('/users', requireAuth, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  const { name, lastname, document, address, age, email, phone } = req.body || {};

  if (!name || !lastname || !document || !address || age === undefined) {
    return res.status(400).json({
      error: "Los campos 'name', 'lastname', 'document', 'address' y 'age' son obligatorios",
    });
  }

  const parsedAge = Number(age);
  
  if (!Number.isInteger(parsedAge) || parsedAge <= 0 || parsedAge > 100) {
    return res.status(400).json({
      error: "El campo 'age' debe ser un número entero entre 1 y 100",
    });
  }

  try {
    const createdUser = await createUser({
      name: String(name).trim(),
      lastname: String(lastname).trim(),
      document: String(document).trim(),
      address: String(address).trim(),
      age: parsedAge,
      email: email ? String(email).trim() : null,
      phone: phone ? String(phone).trim() : null,
    });
    return res.status(201).json(createdUser);
  } catch (err: unknown) {
    const pgError = err as { code?: string; message?: string };
    if (pgError?.code === '23505') {
      return res.status(400).json({
        error: 'Ya existe un usuario registrado con ese número de documento',
      });
    }
    console.error('[SERVER ERROR] Error al crear usuario:', err);
    return res.status(500).json({ error: 'Error interno del servidor al crear usuario' });
  }
});


app.get('/users', async (req: Request, res: Response) => {
  try {
    const filters: UserFilters = {};
    if (typeof req.query.document === 'string') filters.document = req.query.document;
    if (typeof req.query.name === 'string') filters.name = req.query.name;
    if (typeof req.query.lastname === 'string') filters.lastname = req.query.lastname;
    if (typeof req.query.age === 'string') filters.age = req.query.age;

    const users = await getUsers(filters);
    return res.status(200).json(users);
  } catch (err) {
    console.error('[SERVER ERROR] Error al obtener usuarios:', err);
    return res.status(500).json({ error: 'Error al consultar usuarios' });
  }
});

app.get('/users/:id', async (req: Request, res: Response) => {

  const id = req.params.id;

  if (!isValidUUID(id)) {
    return res.status(400).json({ error: 'Formato de identificador UUID inválido' });
  }

  try {
    const user = await getUserById(id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    return res.status(200).json(user);
  } catch (err) {
    console.error('[SERVER ERROR] Error al obtener usuario por ID:', err);
    return res.status(500).json({ error: 'Error al consultar usuario' });
  }
});

app.put('/users/:id', requireAuth, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  const id = req.params.id;

  if (!isValidUUID(id)) {
    return res.status(400).json({ error: 'Formato de identificador UUID inválido' });
  }

  const { name, lastname, document, address, age, email, phone } = req.body || {};

  if (age !== undefined) {
    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge <= 0 || parsedAge > 100) {
      return res.status(400).json({
        error: "El campo 'age' debe ser un número entero entre 1 y 100",
      });
    }
  }

  try {
    const updated = await updateUser(id, {
      name: name !== undefined ? String(name).trim() : undefined,
      lastname: lastname !== undefined ? String(lastname).trim() : undefined,
      document: document !== undefined ? String(document).trim() : undefined,
      address: address !== undefined ? String(address).trim() : undefined,
      age: age !== undefined ? Number(age) : undefined,
      email: email !== undefined ? (email ? String(email).trim() : null) : undefined,
      phone: phone !== undefined ? (phone ? String(phone).trim() : null) : undefined,
    });

    if (!updated) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    return res.status(200).json(updated);
  } catch (err: unknown) {
    const pgError = err as { code?: string; message?: string };
    if (pgError?.code === '23505') {
      return res.status(400).json({
        error: 'Ya existe otro usuario con ese número de documento',
      });
    }
    console.error('[SERVER ERROR] Error al actualizar usuario:', err);
    return res.status(500).json({ error: 'Error al actualizar usuario' });
  }
});

app.delete('/users/:id', requireAuth, requireRole('admin'), async (req: AuthenticatedRequest, res: Response) => {
  const id = req.params.id;

  if (!isValidUUID(id)) {
    return res.status(400).json({ error: 'Formato de identificador UUID inválido' });
  }

  try {
    const deleted = await deleteUser(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Usuario no encontrado o ya eliminado' });
    }
    return res.status(204).send();
  } catch (err) {
    console.error('[SERVER ERROR] Error al eliminar usuario:', err);
    return res.status(500).json({ error: 'Error al eliminar usuario' });
  }
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

async function startServer() {
  const server = app.listen(port, () => {
    console.log(`[INFO] Servidor iniciado en http://localhost:${port}`);

  });

  const shutdown = async (signal: string) => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();