import os
import zipfile
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.requests import Request
from PyPDF2 import PdfMerger
import shutil
import uuid

app = FastAPI(title="PDF Merger Tool")

# Создаем директории если их нет
os.makedirs("uploads", exist_ok=True)
os.makedirs("merged", exist_ok=True)
os.makedirs("static", exist_ok=True)

# Монтируем статические файлы
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

@app.get("/")
async def home(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@app.post("/merge-pdfs")
async def merge_pdfs(zip_file: UploadFile = File(...)):
    if not zip_file.filename.endswith('.zip'):
        raise HTTPException(status_code=400, detail="Файл должен быть в формате ZIP")
    
    # Генерируем уникальные имена для файлов
    upload_id = str(uuid.uuid4())
    zip_path = f"uploads/{upload_id}.zip"
    extract_path = f"uploads/{upload_id}"
    output_path = f"merged/merged_{upload_id}.pdf"
    
    try:
        # Сохраняем ZIP файл
        with open(zip_path, "wb") as buffer:
            shutil.copyfileobj(zip_file.file, buffer)
        
        # Извлекаем ZIP
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(extract_path)
        
        # Ищем PDF файлы
        pdf_files = []
        for root, dirs, files in os.walk(extract_path):
            for file in files:
                if file.lower().endswith('.pdf'):
                    pdf_files.append(os.path.join(root, file))
        
        if not pdf_files:
            raise HTTPException(status_code=400, detail="В ZIP архиве не найдено PDF файлов")
        
        # Сортируем файлы для последовательного объединения
        pdf_files.sort()
        
        # Объединяем PDF
        merger = PdfMerger()
        
        for pdf_file in pdf_files:
            merger.append(pdf_file)
        
        # Сохраняем объединенный файл
        merger.write(output_path)
        merger.close()
        
        return {
            "message": f"Успешно объединено {len(pdf_files)} PDF файлов",
            "download_url": f"/download/{upload_id}",
            "filename": f"merged_{upload_id}.pdf"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ошибка при обработке файлов: {str(e)}")
    
    finally:
        # Очистка временных файлов
        try:
            if os.path.exists(zip_path):
                os.remove(zip_path)
            if os.path.exists(extract_path):
                shutil.rmtree(extract_path)
        except:
            pass

@app.get("/download/{upload_id}")
async def download_merged(upload_id: str):
    file_path = f"merged/merged_{upload_id}.pdf"
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Файл не найден")
    
    return FileResponse(
        file_path,
        filename="merged_document.pdf",
        media_type='application/pdf'
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)