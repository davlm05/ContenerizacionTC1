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

INSERT INTO "user" (name, lastname, document, address, age, email, phone) VALUES
    ('David', 'Lopez', '893748912', 'Tres Rios, Cartago', 20, 'davidlopez@example.com', '88888888'),
    ('Maria', 'Gonzalez', '987654321', 'Curridabat, San Jose', 25, 'mariagonz@example.com', '87777777'),
    ('Juan', 'Perez', '456789123', 'Grecia, Alajuela', 30, 'juanperez@example.com', '86666666'),
    ('Ana', 'Martinez', '321654987', 'Flores, Heredia', 28, 'anamartinez@example.com', '85555555')
ON CONFLICT (document) DO NOTHING;