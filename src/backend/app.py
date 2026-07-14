from flask import Flask, jsonify
from flask_cors import CORS
import random

app = Flask(__name__)
CORS(app)

# ROBOT DATA


robots = [
    {
        "id": "A",
        "x": 1,
        "y": 1,
        "battery": 95,
        "status": "Picking"
    },
    {
        "id": "B",
        "x": 5,
        "y": 1,
        "battery": 82,
        "status": "Delivering"
    },
    {
        "id": "C",
        "x": 0,
        "y": 7,
        "battery": 74,
        "status": "Charging"
    }
]

# OBSTACLES

obstacles = [
    [2, 1],
    [3, 1],
    [4, 1],

    [7, 2],
    [7, 3],
    [7, 4],

    [5, 6],
    [6, 6],
    [7, 6],

    [4, 4],
    [4, 5],

    [2, 8],
    [3, 8]
]

# MOVE ROBOTS

def move_robots():

    for robot in robots:

        direction = random.choice([
            "up",
            "down",
            "left",
            "right"
        ])

        old_x = robot["x"]
        old_y = robot["y"]

        if direction == "up":
            robot["y"] -= 1

        elif direction == "down":
            robot["y"] += 1

        elif direction == "left":
            robot["x"] -= 1

        elif direction == "right":
            robot["x"] += 1

        # GRID LIMIT

        robot["x"] = max(0, min(9, robot["x"]))
        robot["y"] = max(0, min(9, robot["y"]))

        # OBSTACLE CHECK

        if [robot["x"], robot["y"]] in obstacles:

            robot["x"] = old_x
            robot["y"] = old_y

        # BATTERY DRAIN

        robot["battery"] -= random.randint(0, 2)

        if robot["battery"] < 0:
            robot["battery"] = 0

        # LOW BATTERY STATUS

        if robot["battery"] < 20:
            robot["status"] = "Low Battery"


# COLLISION DETECTION

def detect_collision():

    positions = []

    for robot in robots:

        position = (
            robot["x"],
            robot["y"]
        )

        if position in positions:
            return True

        positions.append(position)

    return False


# ROBOTS API

@app.route("/robots")
def get_robots():

    move_robots()

    return jsonify({
        "robots": robots,
        "obstacles": obstacles
    })


# ANALYTICS API

@app.route("/analytics")
def analytics():

    return jsonify({

        "collision_alert": detect_collision(),

        "active_tasks": random.randint(150, 250),

        "system_health": random.randint(94, 100),

        "collision_probability": random.randint(1, 8),

        "traffic": random.choice([
            "Low",
            "Medium",
            "High"
        ]),

        "delivery_speed": round(
            random.uniform(2.0, 4.0),
            1
        ),

        "ai_accuracy": random.randint(95, 99),

        "battery_levels": {
            "A": robots[0]["battery"],
            "B": robots[1]["battery"],
            "C": robots[2]["battery"]
        }
    })


if __name__ == "__main__":
    app.run(debug=True)