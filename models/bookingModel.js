const { sql } = require('../config/database');

const fail = (code) => Object.assign(new Error(code), { code });

exports.create = async (userId, tripId, people) => {
    const transaction = new sql.Transaction();
    try {
        await transaction.begin();

        const seats = await new sql.Request(transaction)
            .input('trip_id', sql.Int, tripId)
            .input('people', sql.Int, people)
            .query(`
        UPDATE Trips
        SET available_seats = available_seats - @people
        WHERE trip_id = @trip_id AND available_seats >= @people
      `);

        if (seats.rowsAffected[0] === 0) {
            const exists = await new sql.Request(transaction)
                .input('trip_id', sql.Int, tripId)
                .query('SELECT 1 AS found FROM Trips WHERE trip_id = @trip_id');

            throw fail(exists.recordset.length === 0 ? 'NOT_FOUND' : 'NOT_ENOUGH_SEATS');
        }

        const booking = await new sql.Request(transaction)
            .input('user_id', sql.Int, userId)
            .input('trip_id', sql.Int, tripId)
            .input('people', sql.Int, people)
            .query(`
        INSERT INTO Bookings (user_id, trip_id, number_of_people, total_price)
        SELECT @user_id, trip_id, @people, price * @people
        FROM Trips WHERE trip_id = @trip_id;

        SELECT booking_id, trip_id, number_of_people, total_price,
       booking_status, created_at
        FROM Bookings WHERE booking_id = SCOPE_IDENTITY();
      `);

        await transaction.commit();
        return booking.recordset[0];
    } catch (err) {
        try { await transaction.rollback(); } catch (_) { /* already rolled back */ }
        throw err;
    }
};

exports.getByUser = async (userId) => {
    const result = await new sql.Request()
        .input('user_id', sql.Int, userId)
        .query(`
      SELECT b.booking_id, b.number_of_people, b.total_price,
             b.booking_status, b.created_at,
             t.trip_id, t.title, t.start_date, t.end_date, t.meeting_point,
             (SELECT TOP 1 i.image_url
              FROM TripImages i
              WHERE i.trip_id = t.trip_id
              ORDER BY i.image_id) AS cover_image
      FROM Bookings b
      INNER JOIN Trips t ON t.trip_id = b.trip_id
      WHERE b.user_id = @user_id
      ORDER BY b.created_at DESC
    `);

    return result.recordset.map((r) => ({
        booking_id: r.booking_id,
        number_of_people: r.number_of_people,
        total_price: r.total_price,
        booking_status: r.booking_status,
        created_at: r.created_at,
        trip: {
            trip_id: r.trip_id,
            title: r.title,
            start_date: r.start_date,
            end_date: r.end_date,
            meeting_point: r.meeting_point,
            cover_image: r.cover_image,
        },
    }));
};

exports.getByUser = async (userId) => {
    const result = await new sql.Request()
        .input('user_id', sql.Int, userId)
        .query(`
      SELECT b.booking_id, b.number_of_people, b.total_price,
             b.booking_status, b.payment_status, b.created_at,
             t.trip_id, t.title, t.start_date, t.end_date, t.meeting_point,
             (SELECT TOP 1 i.image_url
              FROM TripImages i
              WHERE i.trip_id = t.trip_id
              ORDER BY i.image_id) AS cover_image
      FROM Bookings b
      INNER JOIN Trips t ON t.trip_id = b.trip_id
      WHERE b.user_id = @user_id
      ORDER BY b.created_at DESC
    `);

    return result.recordset.map((r) => ({
        booking_id: r.booking_id,
        number_of_people: r.number_of_people,
        total_price: r.total_price,
        booking_status: r.booking_status,
        payment_status: r.payment_status,
        created_at: r.created_at,
        trip: {
            trip_id: r.trip_id,
            title: r.title,
            start_date: r.start_date,
            end_date: r.end_date,
            meeting_point: r.meeting_point,
            cover_image: r.cover_image,
        },
    }));
};