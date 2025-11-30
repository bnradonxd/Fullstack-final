const http = require('http');
const url = require('url');
const fs = require('fs');
const mysql = require('mysql2');

// configuración inicial de la bd
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      
    password: '',  
    database: 'tienda'
});

db.connect(err => {
    if (err) throw 'Error conectando a la base de datos: ' + err.stack;

    console.log('Conectado a la base de datos en MySQL con ID de conexión: ' + db.threadId);
});


// guardar logs de las solicitudes
const logRequest = (method, path) => {
    const logEntry = `${new Date().toISOString()} - Método: ${method} - Ruta: ${path}\n`;
    
    fs.appendFile('server.log', logEntry, (err) => {
        if (err) console.error('Error escribiendo log:', err);
    });
};

// leer el body de la solicitud
const getBodyData = (req) => {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(error);
            }
        });
    });
};




// servidor http 
const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const path = parsedUrl.pathname;
    const method = req.method;
    const query = parsedUrl.query;

    // respuestas json
    res.setHeader('Content-Type', 'application/json');

    // guardar logs
    logRequest(method, req.url);




    // ruta /productos
    if (path === '/productos') {
        

        // GET
        if (method === 'GET') {
            if (query.id) {
                // Traer solo un producto por id 
                db.query('SELECT * FROM productos WHERE id = ?', [query.id], (err, results) => {
                    if (err) {
                        res.statusCode = 500;
                        return res.end(JSON.stringify({ error: err.message }));
                    }
                    if (results.length === 0) {
                        res.statusCode = 404;
                        return res.end(JSON.stringify({ error: 'No se encontró el producto solicitado.' }));
                    }
                    res.statusCode = 200;
                    res.end(JSON.stringify(results[0]));
                });
            } else {

                // traer todos los productos
                db.query('SELECT * FROM productos', (err, results) => {
                    if (err) {
                        res.statusCode = 500;
                        return res.end(JSON.stringify({ error: err.message }));
                    }
                    res.statusCode = 200;
                    res.end(JSON.stringify(results));
                });
            }
        }

                // DELETE 
        else if (method === 'DELETE') {
            if (!query.id) {
                res.statusCode = 400;
                return res.end(JSON.stringify({ error: 'Falta el ID del producto en la URL (...?id=X)' }));
            }

            // eliminación en la bd por id
            db.query('DELETE FROM productos WHERE id = ?', [query.id], (err, result) => {
                if (err) {
                    res.statusCode = 500;
                    return res.end(JSON.stringify({ error: err.message }));
                }
                if (result.affectedRows === 0) {
                    res.statusCode = 404;
                    return res.end(JSON.stringify({ error: 'No se encontró el producto a eliminar' }));
                }
                res.statusCode = 200;
                res.end(JSON.stringify({ message: 'Producto eliminado exitosamente :)' }));
            });
        } 

// PUT (actualizar ) 
        else if (method === 'PUT') {
            if (!query.id) {
                res.statusCode = 400;
                return res.end(JSON.stringify({ error: 'Falta el ID del producto en la URL (...?id=X)' }));
            }
            try {
                const data = await getBodyData(req);
                const { nombre, precio, descripcion } = data;

                //actualización en la bd
                const querySql = 'UPDATE productos SET nombre = ?, precio = ?, descripcion = ? WHERE id = ?';
                db.query(querySql, [nombre, precio, descripcion, query.id], (err, result) => {
                    if (err) {
                        res.statusCode = 500;
                        return res.end(JSON.stringify({ error: err.message }));
                    }
                    if (result.affectedRows === 0) {
                        res.statusCode = 404;
                        return res.end(JSON.stringify({ error: 'No se encontró el producto solicitado' }));
                    }
                    res.statusCode = 200;
                    res.end(JSON.stringify({ message: 'Producto actualizado exitosamente :)' }));
                });
            } catch (e) {
                res.statusCode = 400;
                res.end(JSON.stringify({ error: 'JSON inválido' }));
            }
        }

        // método POST
        else if (method === 'POST') {
            try {
                const data = await getBodyData(req);

            
                const { nombre, precio, descripcion } = data;

                if (!nombre || !precio) {
                    res.statusCode = 400;
                    return res.end(JSON.stringify({ error: 'Es obligatorio especificar nombre y precio' }));
                }

                // insertar producto en la bd
                const querySql = 'INSERT INTO productos (nombre, precio, descripcion) VALUES (?, ?, ?)';
                db.query(querySql, [nombre, precio, descripcion], (err, result) => {
                    if (err) {
                        res.statusCode = 500;
                        return res.end(JSON.stringify({ error: err.message }));
                    }
                    res.statusCode = 201;
                    res.end(JSON.stringify({ message: 'Producto creado exitosamente :)', id: result.insertId }));
                });
            } catch (e) {
                res.statusCode = 400;
                res.end(JSON.stringify({ error: 'JSON inválido' }));
            }
        }


        
        // error de método no permitido
        else {
            res.statusCode = 405;
            res.end(JSON.stringify({ error: 'Nop, método no permitido ❌' }));
        }

    } 
    // Error 404 ruta no encontrada
    else {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: 'No se encontró la ruta (404)' }));
    }
});

// estado del sv
const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});