import dotenv from 'dotenv';

dotenv.config();

export const KEYCLOAK_URL =
  process.env.KC_HOSTNAME || 'http://localhost:8001';

export const REALM = 'ContenerizacionTC1';

const CLIENT_ID =
  process.env.KC_CLIENT_ID || 'tc1-db';


export async function getKeycloakAdminToken(): Promise<string> {

  const params = new URLSearchParams();

  params.append('client_id', 'admin-cli');
  params.append(
    'username',
    process.env.KC_ADMIN_USER || 'admin'
  );
  params.append(
    'password',
    process.env.KC_ADMIN_PASSWORD || 'passwordAdmin'
  );
  params.append('grant_type', 'password');

  const response = await fetch(
    `${KEYCLOAK_URL}/realms/master/protocol/openid-connect/token`,
    {
      method: 'POST',
      headers: {
        'Content-Type':
          'application/x-www-form-urlencoded'
      },
      body: params
    }
  );

  if (!response.ok) {
    const body = await response.text();

    throw new Error(
      `No se pudo obtener token administrativo: ${response.status} ${body}`
    );
  }

  const body = await response.json() as {
    access_token: string
  };

  return body.access_token;
}


async function getClientSecret(): Promise<string> {

  const adminToken =
    await getKeycloakAdminToken();

  const clientsResponse = await fetch(
    `${KEYCLOAK_URL}/admin/realms/${REALM}/clients?clientId=${encodeURIComponent(CLIENT_ID)}`,
    {
      headers: {
        Authorization: `Bearer ${adminToken}`
      }
    }
  );

  if (!clientsResponse.ok) {
    throw new Error(
      `No se pudo consultar el cliente ${CLIENT_ID}`
    );
  }

  const clients = await clientsResponse.json() as Array<{
    id: string;
    clientId: string;
  }>;

  const client = clients.find(
    item => item.clientId === CLIENT_ID
  );

  if (!client) {
    throw new Error(
      `No se encontró el cliente ${CLIENT_ID}`
    );
  }

  const secretResponse = await fetch(
    `${KEYCLOAK_URL}/admin/realms/${REALM}/clients/${client.id}/client-secret`,
    {
      headers: {
        Authorization: `Bearer ${adminToken}`
      }
    }
  );

  if (!secretResponse.ok) {
    throw new Error(
      'No se pudo obtener el client secret'
    );
  }

  const secret = await secretResponse.json() as {
    value: string
  };

  return secret.value;
}


export async function getUserToken(
  username: string,
  password: string
): Promise<string> {

  const clientSecret =
    await getClientSecret();

  const params = new URLSearchParams();

  params.append('client_id', CLIENT_ID);
  params.append('client_secret', clientSecret);
  params.append('username', username);
  params.append('password', password);
  params.append('grant_type', 'password');

  const response = await fetch(
    `${KEYCLOAK_URL}/realms/${REALM}/protocol/openid-connect/token`,
    {
      method: 'POST',
      headers: {
        'Content-Type':
          'application/x-www-form-urlencoded'
      },
      body: params
    }
  );

  if (!response.ok) {
    const body = await response.text();

    throw new Error(
      `No se pudo obtener token de usuario: ${response.status} ${body}`
    );
  }

  const body = await response.json() as {
    access_token: string
  };

  return body.access_token;
}


export async function getAdminUserToken(): Promise<string> {

  return getUserToken(
    process.env.KC_TEST_ADMIN_USER || 'juanprueba',
    process.env.KC_TEST_ADMIN_PASSWORD || 'passwordAdmin'
  );
}