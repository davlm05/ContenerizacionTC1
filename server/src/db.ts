import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

export interface User {
  userID: string;
  name: string;
  lastname: string;
  document: string;
  address: string;
  age: number;
  email: string | null;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface CreateUserDTO {
  name: string;
  lastname: string;
  document: string;
  address: string;
  age: number;
  email?: string | null;
  phone?: string | null;
}

export interface UpdateUserDTO {
  name?: string;
  lastname?: string;
  document?: string;
  address?: string;
  age?: number;
  email?: string | null;
  phone?: string | null;
}

export interface UserFilters {
  document?: string;
  name?: string;
  lastname?: string;
  age?: string;
}

export const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'tc1_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  connectionTimeoutMillis: 5000,
});

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export function isValidUUID(id: unknown): id is string {
  return typeof id === 'string' && UUID_REGEX.test(id);
}

// Inicialización automática del esquema al arrancar
export async function initSchema(): Promise<void> {
  const ddl = `
    CREATE TABLE IF NOT EXISTS "user" (
        userID          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
        name            VARCHAR(50)  NOT NULL, 
        lastname        VARCHAR(50)  NOT NULL,
        document        VARCHAR(15)  NOT NULL UNIQUE,
        address         VARCHAR(200) NOT NULL,
        age             INTEGER      NOT NULL CHECK (age > 0 AND age <= 100),
        email           VARCHAR(150),
        phone           VARCHAR(20),
        createdAt       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        updatedAt       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        deletedAt       TIMESTAMPTZ  DEFAULT NULL
    );
  `;
  try {
    await pool.query(ddl);
    console.log('[DB OK] Esquema verificado/inicializado correctamente en PostgreSQL.');
  } catch (error) {
    console.error('[DB ERROR] Error al inicializar esquema:', error);
  }
}

export async function isReady(): Promise<boolean> {
  try {
    const res = await pool.query('SELECT 1;');
    return (res.rowCount ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function createUser(dto: CreateUserDTO): Promise<User> {
  const query = `
    INSERT INTO "user" (name, lastname, document, address, age, email, phone)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING userID, name, lastname, document, address, age, email, phone, createdAt, updatedAt, deletedAt;
  `;
  const values = [
    dto.name,
    dto.lastname,
    dto.document,
    dto.address,
    dto.age,
    dto.email || null,
    dto.phone || null,
  ];

  const res = await pool.query<User>(query, values);
  return res.rows[0];
}

export async function getUsers(filters: UserFilters): Promise<User[]> {
  let query = `
    SELECT userID, name, lastname, document, address, age, email, phone, createdAt, updatedAt, deletedAt
    FROM "user"
    WHERE deletedAt IS NULL`;

  const values: unknown[] = [];
  let paramIndex = 1;

  if (filters.document) {
    query += ` AND document = $${paramIndex++}`;
    values.push(filters.document);
  }

  if (filters.name) {
    query += ` AND name ILIKE $${paramIndex++}`;
    values.push(`%${filters.name}%`);
  }

  if (filters.lastname) {
    query += ` AND lastname ILIKE $${paramIndex++}`;
    values.push(`%${filters.lastname}%`);
  }

  if (filters.age) {
    query += ` AND age = $${paramIndex++}`;
    values.push(parseInt(filters.age, 10));
  }

  query += ` ORDER BY createdAt DESC;`;

  const res = await pool.query<User>(query, values);
  return res.rows;
}

export async function getUserById(id: string): Promise<User | null> {

  if (!isValidUUID(id)) {
    throw new Error('INVALID_UUID');
  }

  const query = `
    SELECT userID, name, lastname, document, address, age, email, phone, createdAt, updatedAt, deletedAt
    FROM "user"
    WHERE userID = $1::uuid AND deletedAt IS NULL; `;

  const res = await pool.query<User>(query, [id]);
  return res.rows[0] || null;
}

export async function updateUser(id: string, dto: UpdateUserDTO): Promise<User | null> {

  if (!isValidUUID(id)) {
    throw new Error('INVALID_UUID');
  }

  const exists = await getUserById(id);

  if (!exists) {
    return null;
  }

  const query = `
    UPDATE "user"
    SET name = COALESCE($2, name),
        lastname = COALESCE($3, lastname),
        document = COALESCE($4, document),
        address = COALESCE($5, address),
        age = COALESCE($6, age),
        email = COALESCE($7, email),
        phone = COALESCE($8, phone),
        updatedAt = NOW()
    WHERE userID = $1::uuid AND deletedAt IS NULL
    RETURNING userID, name, lastname, document, address, age, email, phone, createdAt, updatedAt, deletedAt;`;

  const values = [
    id,
    dto.name !== undefined ? dto.name : null,
    dto.lastname !== undefined ? dto.lastname : null,
    dto.document !== undefined ? dto.document : null,
    dto.address !== undefined ? dto.address : null,
    dto.age !== undefined ? dto.age : null,
    dto.email !== undefined ? dto.email : null,
    dto.phone !== undefined ? dto.phone : null,
  ];

  const res = await pool.query<User>(query, values);
  return res.rows[0] || null;
}

export async function deleteUser(id: string): Promise<boolean> {

  if (!isValidUUID(id)) {
    throw new Error('INVALID_UUID');
  }

  const query = `
    UPDATE "user"
    SET deletedAt = NOW(), updatedAt = NOW()
    WHERE userID = $1::uuid AND deletedAt IS NULL; `;
  const res = await pool.query(query, [id]);
  return (res.rowCount ?? 0) > 0;
}