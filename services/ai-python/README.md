# AI Python Service

Optional Python service for triage and diagnostics helper flows.

## Location

`services/ai-python`

## Run

```powershell
cd services/ai-python
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python service.py
```

Default URL: `http://127.0.0.1:8000`

Configure Node backends using:

- `PYTHON_AI_URL=http://127.0.0.1:8000`
