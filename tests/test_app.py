import pytest
from app import app

@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

def test_index(client):
    res = client.get('/')
    assert res.status_code == 200
    assert b'ポモドーロタイマー' in res.data

def test_api_history_get(client):
    res = client.get('/api/history')
    assert res.status_code == 200
    data = res.get_json()
    assert 'count' in data and 'focus' in data

def test_api_history_post(client):
    res = client.post('/api/history', json={"count": 2, "focus": 50})
    assert res.status_code == 200
    res2 = client.get('/api/history')
    data = res2.get_json()
    assert data['count'] == 2
    assert data['focus'] == 50
