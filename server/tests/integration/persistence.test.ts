import dotenv from 'dotenv';
import { execSync } from 'child_process';
import { Client } from 'pg';

import {
  getAdminUserToken,
  KEYCLOAK_URL,
  REALM
} from '../helpers/keycloak';

dotenv.config();

jest.setTimeout(120000);

const BASE_URL = 'http://localhost:8080';

async function waitForStack(): Promise<void> {

  for (let attempt = 0; attempt < 60; attempt++) {

    try {

      // Comprobar servidor + PostgreSQL
      const serverResponse = await fetch(
        `${BASE_URL}/ready`
      );

      // Comprobar Keycloak
      const keycloakResponse = await fetch(
        `${KEYCLOAK_URL}/realms/${REALM}/.well-known/openid-configuration`
      );

      if (
        serverResponse.status === 200 &&
        keycloakResponse.status === 200
      ) {
        return;
      }

    } catch {
      // Alguno de los servicios todavía está arrancando.
    }

    await new Promise(resolve =>
      setTimeout(resolve, 2000)
    );
  }

  throw new Error(
    'La pila completa no estuvo lista después de reiniciar Compose'
  );
}


async function removeTestUser(userId: string): Promise<void> {
  const client = new Client({
    host: 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME || 'tc1_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres'
  });

  await client.connect();

  await client.query(
    'DELETE FROM "user" WHERE userID = $1::uuid',
    [userId]
  );

  await client.end();
}


describe('Persistencia de PostgreSQL', () => {

  test('los datos sobreviven a docker compose down y up', async () => {

    const token = await getAdminUserToken();

    const document =
      `P${Date.now().toString().slice(-12)}`;

    let userId: string | undefined;


    // 1. Crear un usuario mediante la API.
    const createResponse = await fetch(
      `${BASE_URL}/users`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: 'Persistencia',
          lastname: 'Jest',
          document: document,
          address: 'Cartago',
          age: 30
        })
      }
    );

    const createdUser = await createResponse.json();

    expect(createResponse.status).toBe(201);

    userId =
      createdUser.userID ??
      createdUser.userid;

    expect(userId).toBeDefined();


    // 2. Destruir los contenedores.
    execSync(
      'docker compose down',
      {
        cwd: process.cwd(),
        stdio: 'inherit'
      }
    );


    // 3. Crear nuevamente los contenedores.
    execSync(
      'docker compose up -d',
      {
        cwd: process.cwd(),
        stdio: 'inherit'
      }
    );


    // 4. Esperar a que la aplicación vuelva a estar disponible.
    await waitForStack();


    // 5. Consultar el mismo usuario después del reinicio.
    const getResponse = await fetch(
      `${BASE_URL}/users/${userId}`
    );

    const persistedUser = await getResponse.json();

    expect(getResponse.status).toBe(200);
    expect(persistedUser.document).toBe(document);
    expect(persistedUser.name).toBe('Persistencia');


    // 6. Limpiar el dato utilizado solamente para la prueba.
    await removeTestUser(userId!);

  });

});