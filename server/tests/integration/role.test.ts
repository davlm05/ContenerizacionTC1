import dotenv from 'dotenv';
import {
  getKeycloakAdminToken,
  getUserToken,
  KEYCLOAK_URL,
  REALM
} from '../helpers/keycloak';

dotenv.config();

const BASE_URL = 'http://localhost:8080';







describe('Autorización por roles con Keycloak', () => {

  test('usuario autenticado sin rol admin recibe 403', async () => {

    const adminToken = await getKeycloakAdminToken();

    const username =
      `jest-user-${Date.now()}`;

    const password =
      `Tmp-${Date.now()}-Aa1!`;

    let createdUserId: string | undefined;


    try {

      // 1. Crear usuario temporal SIN rol admin
      const createResponse = await fetch(
        `${KEYCLOAK_URL}/admin/realms/${REALM}/users`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${adminToken}`,
            'Content-Type': 'application/json'
          },
            body: JSON.stringify({
              username: username,
              firstName: 'Usuario',
              lastName: 'Prueba',
              email: `${username}@example.com`,
              emailVerified: true,
              enabled: true,
              requiredActions: [],
              credentials: [
                {
                  type: 'password',
                  value: password,
                  temporary: false
                }
              ]
            })
        }
      );

      expect(createResponse.status).toBe(201);


      // 2. Obtener el ID del usuario recién creado
      const location = createResponse.headers.get('location');

      expect(location).not.toBeNull();

      createdUserId = location!.split('/').pop();

      expect(createdUserId).toBeDefined();


      // 3. Obtener token válido para ese usuario
      const userToken =
        await getUserToken(username, password);

      expect(userToken).toBeDefined();


      // 4. Intentar utilizar una ruta que exige admin
      const protectedResponse = await fetch(
        `${BASE_URL}/users`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${userToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: 'Usuario',
            lastname: 'SinAdmin',
            document: 'NOADMIN123',
            address: 'San Jose',
            age: 25
          })
        }
      );


      // 5. El token es válido, pero no tiene admin
      expect(protectedResponse.status).toBe(403);

    } finally {

      // 6. Limpiar el usuario temporal de Keycloak
      if (createdUserId) {
        await fetch(
          `${KEYCLOAK_URL}/admin/realms/${REALM}/users/${createdUserId}`,
          {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${adminToken}`
            }
          }
        );
      }
    }

  });

});