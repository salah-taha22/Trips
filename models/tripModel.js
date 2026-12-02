const { sql } = require('../config/database');
const fail = (code) => Object.assign(new Error(code), { code });

exports.create = async (data) => {
    const {
        title, description, start_date, end_date,
        meeting_point, price, capacity, images=[], places=[],
    } = data;

    const transaction = new sql.Transaction();

    try {
        await transaction.begin();

        const tripResult = await new sql.Request(transaction)
            .input('title', sql.NVarChar(150), title.trim())
            .input('description', sql.NVarChar(sql.MAX), description || null)
            .input('start_date', sql.DateTime2, start_date)
            .input('end_date', sql.DateTime2, end_date)
            .input('meeting_point', sql.NVarChar(255), meeting_point.trim())
            .input('price', sql.Decimal(10, 2), price)
            .input('capacity', sql.Int, capacity)
            .query(
                'INSERT INTO Trips (title, description, start_date, end_date, meeting_point, price, capacity, available_seats) OUTPUT INSERTED.trip_id VALUES (@title, @description, @start_date, @end_date, @meeting_point, @price, @capacity, @capacity)'
            );

        const tripId = tripResult.recordset[0].trip_id;
        for (const url of images) {
            await new sql.Request(transaction)
                .input('trip_id', sql.Int, tripId)
                .input('image_url', sql.NVarChar(500), url)
                .query('INSERT INTO TripImages (trip_id, image_url) VALUES (@trip_id, @image_url)');
        }
        for (const place of places) {
            await new sql.Request(transaction)
                .input('trip_id', sql.Int, tripId)
                .input('place_name', sql.NVarChar(150), place)
                .query('INSERT INTO TripPlaces (trip_id, place_name) VALUES (@trip_id, @place_name)');
        }

        await transaction.commit();
        return tripId;
    } catch (err) {
        try { await transaction.rollback(); } catch (_) { }
        throw err;
    }
};

exports.getAll = async () => {
  const result = await new sql.Request().query(`
    SELECT t.trip_id, t.title, t.start_date, t.end_date, t.meeting_point,
           t.price, t.capacity, t.available_seats,
           (SELECT TOP 1 i.image_url
            FROM TripImages i
            WHERE i.trip_id = t.trip_id
            ORDER BY i.image_id) AS cover_image,
           COUNT(p.place_id) AS places_count
    FROM Trips t
    LEFT JOIN TripPlaces p ON p.trip_id = t.trip_id
    GROUP BY t.trip_id, t.title, t.start_date, t.end_date, t.meeting_point,
             t.price, t.capacity, t.available_seats
    ORDER BY t.start_date
  `);
  return result.recordset;
};

exports.getById = async (tripId) => {
  const [tripRes, imagesRes, placesRes] = await Promise.all([
    new sql.Request()
      .input('id', sql.Int, tripId)
      .query(`
        SELECT trip_id, title, description, start_date, end_date,
               meeting_point, price, capacity, available_seats
        FROM Trips WHERE trip_id = @id
      `),
    new sql.Request()
      .input('id', sql.Int, tripId)
      .query('SELECT image_url FROM TripImages WHERE trip_id = @id ORDER BY image_id'),
    new sql.Request()
      .input('id', sql.Int, tripId)
      .query('SELECT place_name FROM TripPlaces WHERE trip_id = @id ORDER BY place_id'),
  ]);

  const trip = tripRes.recordset[0];
  if (!trip) return null;

  return {
    ...trip,
    images: imagesRes.recordset.map((r) => r.image_url),
    places: placesRes.recordset.map((r) => r.place_name),
  };
};

exports.update = async (tripId, data) => {
  const {
    title, description, start_date, end_date,
    meeting_point, price, capacity, images, places,
  } = data;

  const transaction = new sql.Transaction();
  try {
    await transaction.begin();

   
    const current = await new sql.Request(transaction)
      .input('id', sql.Int, tripId)
      .query(`
        SELECT capacity, available_seats
        FROM Trips WITH (UPDLOCK, ROWLOCK)
        WHERE trip_id = @id
      `);

    const row = current.recordset[0];
    if (!row) throw fail('NOT_FOUND');

    const booked = row.capacity - row.available_seats;
    if (capacity < booked) throw fail('CAPACITY_TOO_LOW');

    await new sql.Request(transaction)
      .input('id', sql.Int, tripId)
      .input('title', sql.NVarChar(150), title)
      .input('description', sql.NVarChar(sql.MAX), description || null)
      .input('start_date', sql.DateTime2, start_date)
      .input('end_date', sql.DateTime2, end_date)
      .input('meeting_point', sql.NVarChar(255), meeting_point)
      .input('price', sql.Decimal(10, 2), price)
      .input('capacity', sql.Int, capacity)
      .input('available_seats', sql.Int, capacity - booked)
      .query(`
        UPDATE Trips
        SET title = @title, description = @description,
            start_date = @start_date, end_date = @end_date,
            meeting_point = @meeting_point, price = @price,
            capacity = @capacity, available_seats = @available_seats
        WHERE trip_id = @id
      `);

    if (images !== undefined) {
      await new sql.Request(transaction)
        .input('trip_id', sql.Int, tripId)
        .query('DELETE FROM TripImages WHERE trip_id = @trip_id');

      for (const url of images) {
        await new sql.Request(transaction)
          .input('trip_id', sql.Int, tripId)
          .input('image_url', sql.NVarChar(500), url)
          .query('INSERT INTO TripImages (trip_id, image_url) VALUES (@trip_id, @image_url)');
      }
    }

    if (places !== undefined) {
      await new sql.Request(transaction)
        .input('trip_id', sql.Int, tripId)
        .query('DELETE FROM TripPlaces WHERE trip_id = @trip_id');

      for (const place of places) {
        await new sql.Request(transaction)
          .input('trip_id', sql.Int, tripId)
          .input('place_name', sql.NVarChar(150), place)
          .query('INSERT INTO TripPlaces (trip_id, place_name) VALUES (@trip_id, @place_name)');
      }
    }

    await transaction.commit();
  } catch (err) {
    try { await transaction.rollback(); } catch (_) { /* already rolled back */ }
    throw err;
  }
};

exports.remove = async (tripId) => {
  const result = await new sql.Request()
    .input('id', sql.Int, tripId)
    .query('DELETE FROM Trips WHERE trip_id = @id');

  return result.rowsAffected[0] > 0; // false = الرحلة مش موجودة
};