import psycopg2



def connect_databases():
    conn = psycopg2.connect(
            host="localhost",
            database="exp_databases",
            user="noor",
            password="2003",
            port="5432"
        )
    print("Postgres Connected Successfully")
    return conn


