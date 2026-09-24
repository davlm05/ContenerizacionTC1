import { getAdminUserToken } from '../helpers/keycloak';

const BASE_URL = 'http://localhost:8080';





describe('Manejo de errores de la API', () => {

  test('POST /users con campos obligatorios faltantes devuelve 400', async () => {
    const token = await getAdminUserToken();

    const response = await fetch(`${BASE_URL}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name: 'Incompleto',
        age: 25
      })
    });

    expect(response.status).toBe(400);
  });


  test('POST /users con edad inválida devuelve 400', async () => {
    const token = await getAdminUserToken();

    const response = await fetch(`${BASE_URL}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name: 'Edad',
        lastname: 'Invalida',
        document: 'TEST-EDAD',
        address: 'San Jose',
        age: -5
      })
    });

    expect(response.status).toBe(400);
  });


  test('GET /users/:id con UUID inválido devuelve 400', async () => {
    const response = await fetch(
      `${BASE_URL}/users/esto-no-es-un-uuid`
    );

    expect(response.status).toBe(400);
  });


  test('GET /users/:id con UUID válido inexistente devuelve 404', async () => {
    const nonExistingId =
      '550e8400-e29b-41d4-a716-446655440000';

    const response = await fetch(
      `${BASE_URL}/users/${nonExistingId}`
    );

    expect(response.status).toBe(404);
  });


  test('una ruta inexistente devuelve 404', async () => {
    const response = await fetch(
      `${BASE_URL}/ruta-que-no-existe`
    );

    expect(response.status).toBe(404);
  });

});