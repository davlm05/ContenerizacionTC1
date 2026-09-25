
import dotenv from 'dotenv/config';


export const keycloakConfig = {

  issuer:
    process.env.KC_ISSUER ??
    'http://localhost:8001/realms/ContenerizacionTC1',

  jwksUri:
    process.env.KC_JWKS_URI ??
    'http://Tarea1Keycloak:8080/realms/ContenerizacionTC1/protocol/openid-connect/certs',

};