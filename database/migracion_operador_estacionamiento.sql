-- =====================================================================================
-- Smart-Parking: cada operador solo administra los estacionamientos que él creó.
-- Ejecutar UNA vez en Supabase (SQL Editor -> New query -> pegar -> Run).
-- NO borra datos. No hace falta si vas a ejecutar de nuevo smart_parking_postgres.sql + npm run seed.
--
-- La tabla operador_estacionamiento ya existía en el script; ahora el backend la usa para saber
-- qué estacionamientos son de cada operador. Los estacionamientos que ya tenías (por ejemplo
-- "Plaza Central") no estaban ligados a nadie: aquí se asignan al operador de prueba.
-- =====================================================================================

INSERT INTO operador_estacionamiento (id_usuario, id_estacionamiento)
SELECT u.id_usuario, e.id_estacionamiento
  FROM estacionamiento e
 CROSS JOIN usuario u
 WHERE u.correo = 'operador@smartparking.mx'
   AND NOT EXISTS (SELECT 1 FROM operador_estacionamiento oe WHERE oe.id_estacionamiento = e.id_estacionamiento)
ON CONFLICT DO NOTHING;

-- Para revisar a quién quedó asignado cada estacionamiento:
SELECT e.id_estacionamiento, e.nombre, u.correo AS operador
  FROM estacionamiento e
  LEFT JOIN operador_estacionamiento oe ON oe.id_estacionamiento = e.id_estacionamiento
  LEFT JOIN usuario u ON u.id_usuario = oe.id_usuario
 ORDER BY e.id_estacionamiento;
