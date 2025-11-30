CREATE DATABASE IF NOT EXISTS tienda;
USE tienda;

CREATE TABLE IF NOT EXISTS productos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    precio DECIMAL(10, 2) NOT NULL,
    descripcion TEXT
);

INSERT INTO productos (nombre, precio, descripcion) VALUES ('Nintendo Switch', 500.00, 'Consola portátil y de sobremesa');
