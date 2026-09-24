import { isValidUUID } from '../../src/db';

describe('isValidUUID', () => {

  test('acepta un UUID válido', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';

    expect(isValidUUID(id)).toBe(true);
  });

  test('rechaza un UUID inválido', () => {
    const id = 'esto-no-es-un-uuid';

    expect(isValidUUID(id)).toBe(false);
  });

  test('rechaza valores que no sean string', () => {
    expect(isValidUUID(12345)).toBe(false);
    expect(isValidUUID(null)).toBe(false);
    expect(isValidUUID(undefined)).toBe(false);
  });

});