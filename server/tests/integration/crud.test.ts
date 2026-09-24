import { getAdminUserToken } from '../helpers/keycloak';

const BASE_URL = 'http://localhost:8080';




describe('CRUD de usuarios con PostgreSQL y Keycloak', () => {

  test('crear, consultar, filtrar, actualizar y eliminar un usuario', async () => {

    const token = await getAdminUserToken();


    const document = `T${Date.now().toString().slice(-12)}`;


    // 1. CREAR
    const createResponse = await fetch(`${BASE_URL}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name: 'Usuario',
        lastname: 'PruebaJest',
        document: document,
        address: 'San Jose',
        age: 25,
        email: 'jest@example.com',
        phone: '8888-8888'
      })
    });

    const createdUser = await createResponse.json();

    expect(createResponse.status).toBe(201);

    const userId =
      createdUser.userID ??
      createdUser.userid;

    expect(userId).toBeDefined();


    // 2. CONSULTAR POR ID
    const getResponse = await fetch(
      `${BASE_URL}/users/${userId}`
    );

    const obtainedUser = await getResponse.json();

    expect(getResponse.status).toBe(200);
    expect(obtainedUser.document).toBe(document);
    expect(obtainedUser.name).toBe('Usuario');


    // 3. FILTRAR POR DOCUMENTO
    const filterResponse = await fetch(
      `${BASE_URL}/users?document=${encodeURIComponent(document)}`
    );

    const filteredUsers = await filterResponse.json();

    expect(filterResponse.status).toBe(200);
    expect(Array.isArray(filteredUsers)).toBe(true);
    expect(filteredUsers.length).toBeGreaterThan(0);

    expect(
      filteredUsers.some(
        (user: any) => user.document === document
      )
    ).toBe(true);


    // 4. ACTUALIZAR
    const updateResponse = await fetch(
      `${BASE_URL}/users/${userId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          address: 'Cartago',
          age: 26
        })
      }
    );

    const updatedUser = await updateResponse.json();

    expect(updateResponse.status).toBe(200);
    expect(updatedUser.address).toBe('Cartago');
    expect(updatedUser.age).toBe(26);


    // 5. ELIMINAR
    const deleteResponse = await fetch(
      `${BASE_URL}/users/${userId}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    expect(deleteResponse.status).toBe(204);


    // 6. COMPROBAR QUE YA NO EXISTE
    const afterDeleteResponse = await fetch(
      `${BASE_URL}/users/${userId}`
    );

    expect(afterDeleteResponse.status).toBe(404);

  });

});