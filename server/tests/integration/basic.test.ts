const BASE_URL = 'http://localhost:8080';

describe('Integración básica de la API', () => {

  test('GET /health devuelve 200 y status ok', async () => {
    const response = await fetch(`${BASE_URL}/health`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      status: 'ok'
    });
  });


  test('GET /ready devuelve 200 cuando PostgreSQL está disponible', async () => {
    const response = await fetch(`${BASE_URL}/ready`);
    const body = await response.json();

    expect(response.status).toBe(200);

    expect(body).toEqual({
      status: 'ready',
      database: 'connected'
    });
  });


  test('GET /users devuelve 200 y una lista', async () => {
    const response = await fetch(`${BASE_URL}/users`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(body)).toBe(true);
  });

});