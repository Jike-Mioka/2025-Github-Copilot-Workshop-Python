from flask import Flask, render_template, request, jsonify, session
from datetime import datetime
from flask import g
import os
import json

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'pomodoro_secret')

DATA_FILE = 'pomodoro_history.json'

def load_history():
    if not os.path.exists(DATA_FILE):
        return {}
    with open(DATA_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)

def save_history(data):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/history', methods=['GET', 'POST'])
def api_history():
    today = datetime.now().strftime('%Y%m%d')
    data = load_history()
    if request.method == 'GET':
        hist = data.get(today, {"count": 0, "focus": 0})
        return jsonify(hist)
    elif request.method == 'POST':
        req = request.get_json()
        count = req.get('count', 0)
        focus = req.get('focus', 0)
        data[today] = {"count": count, "focus": focus}
        save_history(data)
        return jsonify({"status": "ok"})

if __name__ == '__main__':
    app.run(debug=True)
