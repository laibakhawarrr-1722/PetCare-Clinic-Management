import os
from flask import session
from werkzeug.security import generate_password_hash, check_password_hash
from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")

if not app.config["SECRET_KEY"]:
    raise RuntimeError("SECRET_KEY environment variable is required")

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False
CORS(
    app,
    supports_credentials=True,
    origins=["http://localhost:5173"]
)

# DATABASE CONNECTION
def get_db_connection():
    return mysql.connector.connect(
        host=os.environ.get("DB_HOST", "localhost"),
        user=os.environ.get("DB_USER", "root"),
        password=os.environ.get("DB_PASSWORD", ""),
        database=os.environ.get("DB_NAME", "petcare_db"),
        port=int(os.environ.get("DB_PORT", "3306"))
    )




# Resolve the actual primary-key column used by the existing users table.
# Supports both common schemas: user_id and id.
def get_users_id_column(cursor):
    cursor.execute("SHOW COLUMNS FROM users")
    columns = cursor.fetchall()
    names = {
        column.get("Field") if isinstance(column, dict) else column[0]
        for column in columns
    }
    if "user_id" in names:
        return "user_id"
    if "id" in names:
        return "id"
    raise RuntimeError("The users table must have either a user_id or id column.")

# HOME ROUTE
@app.route("/")
def home():
    return jsonify({
        "message": "Welcome to PetCare Management System!"
    })


# ADD OWNER
@app.route("/api/owners", methods=["POST"])
def add_owner():
    data = request.get_json(silent=True) or {}

    if not data.get("name"):
        return jsonify({"error": "Owner name is required"}), 400

    try:
        db = get_db_connection()
        cursor = db.cursor()

        sql = """
        INSERT INTO owners (name, phone, email, address)
        VALUES (%s, %s, %s, %s)
        """

        values = (
            data.get("name"),
            data.get("phone"),
            data.get("email"),
            data.get("address")
        )

        cursor.execute(sql, values)
        db.commit()
        owner_id = cursor.lastrowid

        cursor.close()
        db.close()

        return jsonify({
            "message": "Owner added successfully!",
            "owner_id": owner_id
        }), 201

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# VIEW OWNERS
@app.route("/api/owners", methods=["GET"])
def get_owners():
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        cursor.execute("SELECT * FROM owners")
        owners = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify(owners)

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ADD PET
@app.route("/api/pets", methods=["POST"])
def add_pet():
    data = request.get_json(silent=True) or {}

    if not data.get("name") or not data.get("owner_id"):
        return jsonify({
            "error": "Pet name and owner ID are required"
        }), 400

    try:
        db = get_db_connection()
        cursor = db.cursor()

        sql = """
        INSERT INTO pets
        (name, species, breed, age, gender, owner_id)
        VALUES (%s, %s, %s, %s, %s, %s)
        """

        values = (
            data.get("name"),
            data.get("species"),
            data.get("breed"),
            data.get("age"),
            data.get("gender"),
            data.get("owner_id")
        )

        cursor.execute(sql, values)
        db.commit()
        pet_id = cursor.lastrowid

        cursor.close()
        db.close()

        return jsonify({
            "message": "Pet added successfully!",
            "pet_id": pet_id
        }), 201

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# VIEW ALL PETS
@app.route("/api/pets", methods=["GET"])
def get_pets():
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        sql = """
        SELECT pets.*, owners.name AS owner_name
        FROM pets
        LEFT JOIN owners
        ON pets.owner_id = owners.owner_id
        """

        cursor.execute(sql)
        pets = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify(pets)

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# UPDATE PET
@app.route("/api/pets/<int:pet_id>", methods=["PUT"])
def update_pet(pet_id):
    data = request.get_json(silent=True) or {}

    if not data.get("name") or not data.get("owner_id"):
        return jsonify({
            "error": "Pet name and owner ID are required"
        }), 400

    try:
        db = get_db_connection()
        cursor = db.cursor()

        sql = """
        UPDATE pets
        SET name=%s, species=%s, breed=%s,
            age=%s, gender=%s, owner_id=%s
        WHERE pet_id=%s
        """

        values = (
            data.get("name"),
            data.get("species"),
            data.get("breed"),
            data.get("age"),
            data.get("gender"),
            data.get("owner_id"),
            pet_id
        )

        cursor.execute(sql, values)
        db.commit()

        if cursor.rowcount == 0:
            cursor.close()
            db.close()
            return jsonify({"error": "Pet not found"}), 404

        cursor.close()
        db.close()

        return jsonify({
            "message": "Pet updated successfully!"
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# DELETE PET
@app.route("/api/pets/<int:pet_id>", methods=["DELETE"])
def delete_pet(pet_id):
    try:
        db = get_db_connection()
        cursor = db.cursor()

        cursor.execute(
            "DELETE FROM pets WHERE pet_id=%s",
            (pet_id,)
        )

        db.commit()

        if cursor.rowcount == 0:
            cursor.close()
            db.close()
            return jsonify({"error": "Pet not found"}), 404

        cursor.close()
        db.close()

        return jsonify({
            "message": "Pet deleted successfully!"
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ADD DOCTOR
@app.route("/api/doctors", methods=["POST"])
def add_doctor():
    data = request.get_json(silent=True) or {}

    if not data.get("name"):
        return jsonify({"error": "Doctor name is required"}), 400

    try:
        db = get_db_connection()
        cursor = db.cursor()

        sql = """
        INSERT INTO doctors (name, specialization, phone, email)
        VALUES (%s, %s, %s, %s)
        """

        values = (
            data.get("name"),
            data.get("specialization"),
            data.get("phone"),
            data.get("email")
        )

        cursor.execute(sql, values)
        db.commit()
        doctor_id = cursor.lastrowid

        cursor.close()
        db.close()

        return jsonify({
            "message": "Doctor added successfully!",
            "doctor_id": doctor_id
        }), 201

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# VIEW DOCTORS
@app.route("/api/doctors", methods=["GET"])
def get_doctors():
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        cursor.execute("SELECT * FROM doctors")
        doctors = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify(doctors)

    except Exception as e:
        return jsonify({"error": str(e)}), 500
    # ADD APPOINTMENT
@app.route("/api/appointments", methods=["POST"])
def add_appointment():
    data = request.get_json(silent=True) or {}

    if not data.get("pet_id") or not data.get("doctor_id") or not data.get("appointment_date"):
        return jsonify({
            "error": "Pet ID, Doctor ID and appointment date are required"
        }), 400

    try:
        db = get_db_connection()
        cursor = db.cursor()

        sql = """
        INSERT INTO appointments
        (pet_id, doctor_id, appointment_date, reason, status)
        VALUES (%s, %s, %s, %s, %s)
        """

        values = (
            data.get("pet_id"),
            data.get("doctor_id"),
            data.get("appointment_date"),
            data.get("reason"),
            data.get("status", "Scheduled")
        )

        cursor.execute(sql, values)
        db.commit()
        appointment_id = cursor.lastrowid

        cursor.close()
        db.close()

        return jsonify({
            "message": "Appointment booked successfully!",
            "appointment_id": appointment_id
        }), 201

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# VIEW APPOINTMENTS
@app.route("/api/appointments", methods=["GET"])
def get_appointments():
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        sql = """
        SELECT appointments.*,
               pets.name AS pet_name,
               doctors.name AS doctor_name
        FROM appointments
        LEFT JOIN pets ON appointments.pet_id = pets.pet_id
        LEFT JOIN doctors ON appointments.doctor_id = doctors.doctor_id
        """

        cursor.execute(sql)
        appointments = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify(appointments)

    except Exception as e:
        return jsonify({"error": str(e)}), 500
    # ADD MEDICAL RECORD
@app.route("/api/medical-records", methods=["POST"])
def add_medical_record():
    data = request.get_json(silent=True) or {}

    if not data.get("pet_id") or not data.get("doctor_id"):
        return jsonify({
            "error": "Pet ID and Doctor ID are required"
        }), 400

    try:
        db = get_db_connection()
        cursor = db.cursor()

        sql = """
        INSERT INTO medical_records
        (pet_id, doctor_id, diagnosis, treatment, record_date)
        VALUES (%s, %s, %s, %s, %s)
        """

        values = (
            data.get("pet_id"),
            data.get("doctor_id"),
            data.get("diagnosis"),
            data.get("treatment"),
            data.get("record_date")
        )

        cursor.execute(sql, values)
        db.commit()
        record_id = cursor.lastrowid

        cursor.close()
        db.close()

        return jsonify({
            "message": "Medical record added successfully!",
            "record_id": record_id
        }), 201

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# VIEW MEDICAL RECORDS
@app.route("/api/medical-records", methods=["GET"])
def get_medical_records():
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        sql = """
        SELECT medical_records.*,
               pets.name AS pet_name,
               doctors.name AS doctor_name
        FROM medical_records
        LEFT JOIN pets ON medical_records.pet_id = pets.pet_id
        LEFT JOIN doctors ON medical_records.doctor_id = doctors.doctor_id
        """

        cursor.execute(sql)
        records = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify(records)

    except Exception as e:
        return jsonify({"error": str(e)}), 500
  # ADD VACCINATION
@app.route("/api/vaccinations", methods=["POST"])
def add_vaccination():
    data = request.get_json(silent=True) or {}

    if not data.get("pet_id") or not data.get("vaccine_name"):
        return jsonify({
            "error": "Pet ID and vaccine name are required"
        }), 400

    try:
        db = get_db_connection()
        cursor = db.cursor()

        sql = """
        INSERT INTO vaccinations
        (pet_id, vaccine_name, vaccination_date, next_due_date)
        VALUES (%s, %s, %s, %s)
        """

        values = (
            data.get("pet_id"),
            data.get("vaccine_name"),
            data.get("vaccination_date"),
            data.get("next_due_date")
        )

        cursor.execute(sql, values)
        db.commit()
        vaccine_id = cursor.lastrowid

        cursor.close()
        db.close()

        return jsonify({
            "message": "Vaccination added successfully!",
            "vaccine_id": vaccine_id
        }), 201

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# VIEW VACCINATIONS
@app.route("/api/vaccinations", methods=["GET"])
def get_vaccinations():
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        sql = """
        SELECT vaccinations.*,
               pets.name AS pet_name
        FROM vaccinations
        LEFT JOIN pets ON vaccinations.pet_id = pets.pet_id
        """

        cursor.execute(sql)
        vaccinations = cursor.fetchall()

        cursor.close()
        db.close()

        return jsonify(vaccinations)

    except Exception as e:
        return jsonify({"error": str(e)}), 500  

@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not full_name or not email or not password:
        return jsonify({"error": "All fields are required"}), 400

    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        hashed_password = generate_password_hash(password)
        cursor.execute(
            "INSERT INTO users (full_name, email, password) VALUES (%s, %s, %s)",
            (full_name, email, hashed_password)
        )
        conn.commit()
        return jsonify({"message": "Registration successful"}), 201

    except mysql.connector.IntegrityError:
        return jsonify({"error": "Email already registered"}), 409

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        conn.close()


@app.route("/api/auth/login", methods=["POST"])
def login():

    data = request.get_json() or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM users WHERE email = %s",
            (email,)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(
            user["password"], password
        ):
            return jsonify({
                "error": "Invalid email or password"
            }), 401

        # Detect the real ID column in this database instead of assuming its name.
        id_column = "user_id" if "user_id" in user else "id" if "id" in user else None
        if not id_column:
            return jsonify({"error": "Users table has no user_id or id column"}), 500

        session.clear()
        session["user_id"] = user[id_column]

        return jsonify({
            "message": "Login successful",
            "user": {
                "user_id": user[id_column],
                "full_name": user.get("full_name", ""),
                "email": user.get("email", ""),
                "role": user.get("role", "staff")
            }
        }), 200

    finally:
        cursor.close()
        conn.close()


# ==============================
# CHECK LOGIN
# ==============================

@app.route("/api/auth/me", methods=["GET"])
def current_user():

    if "user_id" not in session:
        return jsonify({"error": "Not logged in"}), 401

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        id_column = get_users_id_column(cursor)
        cursor.execute(
            f"""
            SELECT {id_column} AS user_id, full_name, email, role
            FROM users
            WHERE {id_column} = %s
            """,
            (session["user_id"],)
        )

        user = cursor.fetchone()

        if not user:
            session.clear()
            return jsonify({"error": "User not found"}), 404

        return jsonify({"user": user}), 200

    finally:
        cursor.close()
        conn.close()


# ==============================
# USER LOGOUT
# ==============================

@app.route("/api/auth/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logged out successfully"
    }), 200

# =====================================
# PETCARE LOGIN AND REGISTRATION SYSTEM
# =====================================

@app.route('/api/register', methods=['POST'])
def register_old():
    data = request.get_json() or {}

    full_name = data.get('full_name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not full_name or not email or not password:
        return jsonify({'message': 'All fields are required'}), 400

    if len(password) < 8:
        return jsonify({'message': 'Password must be at least 8 characters'}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "SELECT user_id FROM users WHERE email = %s",
            (email,)
        )

        if cursor.fetchone():
            return jsonify({'message': 'Email already registered'}), 409

        hashed_password = generate_password_hash(password)

        cursor.execute(
            """INSERT INTO users (full_name, email, password, role)
               VALUES (%s, %s, %s, %s)""",
            (full_name, email, hashed_password, 'staff')
        )

        conn.commit()

        return jsonify({'message': 'Registration successful'}), 201

    except Exception as e:
        conn.rollback()
        return jsonify({'message': str(e)}), 500

    finally:
        cursor.close()
        conn.close()


@app.route('/api/login', methods=['POST'])
def login_legacy():
    data = request.get_json() or {}

    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'message': 'Email and password are required'}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM users WHERE email = %s",
            (email,)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(user['password'], password):
            return jsonify({'message': 'Invalid email or password'}), 401

        session['user_id'] = user['user_id']
        session['user_role'] = user['role']

        return jsonify({
            'message': 'Login successful',
            'user': {
                'user_id': user['user_id'],
                'full_name': user['full_name'],
                'email': user['email'],
                'role': user['role']
            }
        }), 200

    finally:
        cursor.close()
        conn.close()


@app.route('/api/logout', methods=['POST'])
def logout_legacy():
    session.clear()
    return jsonify({'message': 'Logged out successfully'}), 200

# =====================================
# ACCOUNT PROFILE AND PASSWORD SETTINGS
# =====================================

@app.route("/api/account/profile", methods=["GET"])
def get_account_profile():
    if "user_id" not in session:
        return jsonify({"error": "Please log in first"}), 401

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        id_column = get_users_id_column(cursor)
        cursor.execute(
            f"SELECT {id_column} AS user_id, full_name, email, role FROM users WHERE {id_column} = %s",
            (session["user_id"],)
        )
        user = cursor.fetchone()
        if not user:
            session.clear()
            return jsonify({"error": "Account not found"}), 404
        return jsonify({"user": user}), 200
    finally:
        cursor.close()
        conn.close()


@app.route("/api/account/profile", methods=["PUT"])
def update_account_profile():
    if "user_id" not in session:
        return jsonify({"error": "Please log in first"}), 401

    data = request.get_json(silent=True) or {}
    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()

    if not full_name or not email:
        return jsonify({"error": "Name and email are required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        id_column = get_users_id_column(cursor)
        cursor.execute(
            f"UPDATE users SET full_name = %s, email = %s WHERE {id_column} = %s",
            (full_name, email, session["user_id"])
        )
        conn.commit()
        return jsonify({"message": "Account details updated successfully"}), 200
    except mysql.connector.IntegrityError:
        conn.rollback()
        return jsonify({"error": "This email is already being used"}), 409
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


@app.route("/api/account/change-password", methods=["POST"])
def change_account_password():
    if "user_id" not in session:
        return jsonify({"error": "Please log in first"}), 401

    data = request.get_json(silent=True) or {}
    current_password = data.get("current_password", "")
    new_password = data.get("new_password", "")
    confirm_password = data.get("confirm_password", "")

    if not current_password or not new_password or not confirm_password:
        return jsonify({"error": "Please fill in all password fields"}), 400
    if len(new_password) < 8:
        return jsonify({"error": "New password must be at least 8 characters"}), 400
    if new_password != confirm_password:
        return jsonify({"error": "New password and confirmation do not match"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        id_column = get_users_id_column(cursor)
        cursor.execute(
            f"SELECT password FROM users WHERE {id_column} = %s",
            (session["user_id"],)
        )
        user = cursor.fetchone()
        if not user or not check_password_hash(user["password"], current_password):
            return jsonify({"error": "Current password is incorrect"}), 400

        cursor.execute(
            f"UPDATE users SET password = %s WHERE {id_column} = %s",
            (generate_password_hash(new_password), session["user_id"])
        )
        conn.commit()
        return jsonify({"message": "Password changed successfully"}), 200
    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


if __name__ == "__main__":
    app.run(debug=True, port=5000)
    