class PDFMerger {
    constructor() {
        this.fileInput = document.getElementById('fileInput');
        this.uploadArea = document.getElementById('uploadArea');
        this.progressArea = document.getElementById('progressArea');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.resultArea = document.getElementById('resultArea');
        this.downloadLink = document.getElementById('downloadLink');
        this.successMessage = document.getElementById('successMessage');
        
        this.initEventListeners();
    }
    
    initEventListeners() {
        // Обработчик выбора файла
        this.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFile(e.target.files[0]);
            }
        });
        
        // Drag and drop
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('dragover');
        });
        
        this.uploadArea.addEventListener('dragleave', () => {
            this.uploadArea.classList.remove('dragover');
        });
        
        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('dragover');
            
            if (e.dataTransfer.files.length > 0) {
                const file = e.dataTransfer.files[0];
                if (file.name.endsWith('.zip')) {
                    this.handleFile(file);
                } else {
                    alert('Пожалуйста, загрузите файл в формате ZIP');
                }
            }
        });
        
        // УБИРАЕМ обработчик клика по всей области
        // Оставляем только клик по кнопке
        document.querySelector('.file-label').addEventListener('click', (e) => {
            e.preventDefault();
            this.fileInput.click();
        });
    }
    
    async handleFile(file) {
        if (!file.name.endsWith('.zip')) {
            alert('Пожалуйста, выберите файл в формате ZIP');
            return;
        }
        
        const formData = new FormData();
        formData.append('zip_file', file);
        
        this.showProgress();
        
        try {
            const response = await fetch('/merge-pdfs', {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Произошла ошибка при обработке файла');
            }
            
            const result = await response.json();
            this.showResult(result);
            
        } catch (error) {
            this.showError(error.message);
        }
    }
    
    showProgress() {
        this.uploadArea.style.display = 'none';
        this.resultArea.style.display = 'none';
        this.progressArea.style.display = 'block';
        
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 10;
            if (progress >= 90) {
                progress = 90;
                clearInterval(interval);
            }
            this.progressFill.style.width = `${progress}%`;
        }, 200);
    }
    
    showResult(result) {
        this.progressFill.style.width = '100%';
        this.progressText.textContent = 'Готово!';
        
        setTimeout(() => {
            this.progressArea.style.display = 'none';
            this.resultArea.style.display = 'block';
            this.successMessage.textContent = result.message;
            this.downloadLink.href = result.download_url;
        }, 500);
    }
    
    showError(message) {
        this.progressArea.style.display = 'none';
        this.uploadArea.style.display = 'block';
        alert(`Ошибка: ${message}`);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new PDFMerger();
});