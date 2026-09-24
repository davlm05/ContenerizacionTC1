import { getAdminUserToken } from '../helpers/keycloak';



const BASE_URL = 'http://localhost:8080';





describe('Autenticación de rutas protegidas', () => {

  test('POST /users sin token devuelve 401', async () => {

    const response = await fetch(`${BASE_URL}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: 'Usuario',
        lastname: 'SinToken',
        document: 'TEST-SIN-TOKEN',
        address: 'San Jose',
        age: 25
      })
    });

    expect(response.status).toBe(401);

  });


  test('Keycloak entrega un token válido al usuario admin', async () => {

    const token = await getAdminUserToken();

    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(0);

  });

});