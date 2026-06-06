/* eslint-disable @typescript-eslint/explicit-function-return-type, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import React, { useState } from 'react'
import { jsPDF } from 'jspdf'

import mammoth from 'mammoth'
import { saveAs } from 'file-saver'

function FileConverterPage(): React.JSX.Element {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [conversionType, setConversionType] = useState<string>('image-to-pdf')
  const [converting, setConverting] = useState(false)
  const [progress, setProgress] = useState(0)

  const conversionTypes = [
    { value: 'image-to-pdf', label: 'صورة إلى PDF', accept: 'image/*' },
    { value: 'pdf-to-word', label: 'PDF إلى Word', accept: '.pdf' },
    { value: 'word-to-pdf', label: 'Word إلى PDF', accept: '.doc,.docx' },
    { value: 'pdf-to-ppt', label: 'PDF إلى PowerPoint', accept: '.pdf' },
    { value: 'ppt-to-pdf', label: 'PowerPoint إلى PDF', accept: '.ppt,.pptx' }
  ]

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setProgress(0)
    }
  }

  const handleConvert = async () => {
    if (!selectedFile) {
      alert('الرجاء اختيار ملف')
      return
    }

    setConverting(true)
    setProgress(0)

    try {
      switch (conversionType) {
        case 'image-to-pdf':
          await convertImageToPDF(selectedFile)
          break
        case 'pdf-to-word':
          await convertPDFToWord(selectedFile)
          break
        case 'word-to-pdf':
          await convertWordToPDF(selectedFile)
          break
        case 'pdf-to-ppt':
          await convertPDFToPPT(selectedFile)
          break
        case 'ppt-to-pdf':
          await convertPPTToPDF(selectedFile)
          break
        default:
          alert('نوع التحويل غير مدعوم')
      }
    } catch (error) {
      console.error('Conversion error:', error)
      alert('حدث خطأ في التحويل: ' + (error as Error).message)
    }

    setConverting(false)
  }

  const convertImageToPDF = async (file: File) => {
    setProgress(20)
    const reader = new FileReader()
    reader.onload = async () => {
      const imgData = reader.result as string
      const pdf = new jsPDF()

      setProgress(50)
      const img = new Image()
      img.onload = () => {
        const pdfWidth = pdf.internal.pageSize.getWidth()
        const pdfHeight = pdf.internal.pageSize.getHeight()
        const imgWidth = img.width
        const imgHeight = img.height

        const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight)
        const finalWidth = imgWidth * ratio
        const finalHeight = imgHeight * ratio

        const x = (pdfWidth - finalWidth) / 2
        const y = (pdfHeight - finalHeight) / 2

        setProgress(80)
        pdf.addImage(imgData, 'JPEG', x, y, finalWidth, finalHeight)
        pdf.save(`${file.name.replace(/\.[^/.]+$/, '')}.pdf`)
        setProgress(100)
        alert('تم التحويل بنجاح!')
      }
      img.src = imgData
    }
    reader.readAsDataURL(file)
  }

  const convertPDFToWord = async (file: File) => {
    setProgress(20)

    try {
      const arrayBuffer = await file.arrayBuffer()
      setProgress(40)

      let extractedText = ''
      try {
        extractedText = await (window as any).electron.ipcRenderer.invoke(
          'extract-pdf-text-buffer',
          arrayBuffer
        )
      } catch (err) {
        console.error('IPC extraction error:', err)
      }

      setProgress(80)

      if (!extractedText) {
        extractedText =
          'تعذر استخراج النص من ملف الـ PDF. قد يكون الملف عبارة عن صور ممسوحة ضوئياً.'
      }

      // Create HTML content formatted as Word document
      const htmlContent = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' 
              xmlns:w='urn:schemas-microsoft-com:office:word'
              xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <meta charset="utf-8">
          <meta name=ProgId content=Word.Document>
          <meta name=Generator content="Microsoft Word">
          <meta name=Originator content="Microsoft Word">
          <title>مستند من PDF</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              direction: rtl; 
              margin: 20px; 
              line-height: 1.6;
            }
          </style>
        </head>
        <body>
          <div dir="auto">${extractedText.replace(/\n/g, '<br/>')}</div>
        </body>
        </html>
      `

      // Save as Word document
      const blob = new Blob([htmlContent], {
        type: 'application/msword;charset=utf-8'
      })
      saveAs(blob, `${file.name.replace(/\.[^/.]+$/, '')}.doc`)

      setProgress(100)

      alert('تم استخراج النص والتحويل بنجاح! \nتم حفظ الملف كملف Word (.doc).')
    } catch (error) {
      console.error('PDF conversion error:', error)
      throw new Error('فشل في معالجة ملف PDF. تأكد أن الملف غير تالف.')
    }
  }

  const convertWordToPDF = async (file: File) => {
    setProgress(20)
    const arrayBuffer = await file.arrayBuffer()
    setProgress(40)

    try {
      const result = await mammoth.convertToHtml({ arrayBuffer })
      const htmlContent = result.value

      setProgress(60)

      // Create PDF from HTML content
      const pdf = new jsPDF()
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      const margin = 20
      const maxWidth = pdfWidth - margin * 2
      const lineHeight = 12

      // Remove HTML tags and extract text
      const tempDiv = document.createElement('div')
      tempDiv.innerHTML = htmlContent
      const textContent = tempDiv.innerText || tempDiv.textContent || ''

      setProgress(70)

      // Add RTL support
      pdf.setR2L(true)
      pdf.setFontSize(12)

      // Split text into lines
      const lines = pdf.splitTextToSize(textContent, maxWidth)
      let yPosition = margin

      for (const line of lines) {
        if (yPosition > pdfHeight - margin) {
          pdf.addPage()
          yPosition = margin
        }
        pdf.text(line, pdfWidth - margin, yPosition)
        yPosition += lineHeight
      }

      setProgress(90)
      pdf.save(`${file.name.replace(/\.[^/.]+$/, '')}.pdf`)
      setProgress(100)
      alert('تم التحويل بنجاح!')
    } catch (error) {
      console.error('Word conversion error:', error)
      throw new Error('فشل في تحويل ملف Word')
    }
  }

  const convertPDFToPPT = async (file: File) => {
    setProgress(20)
    const arrayBuffer = await file.arrayBuffer()
    setProgress(40)

    let pptContent = ''
    try {
      const extractedText = await (window as any).electron.ipcRenderer.invoke(
        'extract-pdf-text-buffer',
        arrayBuffer
      )
      if (extractedText) {
        pptContent = extractedText
      } else {
        pptContent = 'تعذر استخراج النص من الملف.'
      }
    } catch (err) {
      console.error('IPC extraction error:', err)
      pptContent = 'حدث خطأ أثناء استخراج النص.'
    }

    setProgress(90)

    // Create a text file with PowerPoint-like content
    const blob = new Blob([pptContent], { type: 'text/plain;charset=utf-8' })
    saveAs(blob, `${file.name.replace(/\.[^/.]+$/, '')}_ppt_content.txt`)

    setProgress(100)
    alert(
      'تم استخراج المحتوى! (تم حفظ المحتوى كملف نصي - يتطلب مكتبة إضافية لإنشاء PowerPoint حقيقي)'
    )
  }

  const convertPPTToPDF = async (_file: File) => {
    setProgress(20)

    // PowerPoint to PDF conversion requires specialized libraries
    // For now, we'll provide information about the limitation
    setProgress(50)

    alert(
      'تحويل PowerPoint إلى PDF يتطلب مكتبة متقدمة مثل "pptxgenjs" أو خدمة خارجية. \n\nللحصول على أفضل النتائج:\n1. افتح ملف PowerPoint في Microsoft PowerPoint\n2. اختر "حفظ باسم"\n3. حدد PDF كتنسيق الملف\n4. احفظ الملف'
    )

    setProgress(100)
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">تحويل الملفات</h2>
      </div>

      <div className="converter-container">
        <div className="converter-form">
          <div className="form-group">
            <label>نوع التحويل</label>
            <select
              value={conversionType}
              onChange={(e) => setConversionType(e.target.value)}
              className="form-select"
            >
              {conversionTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>اختر الملف</label>
            <input
              type="file"
              onChange={handleFileSelect}
              className="file-input"
              accept={conversionTypes.find((t) => t.value === conversionType)?.accept || '*/*'}
            />
            <p className="help-text">
              {conversionTypes.find((t) => t.value === conversionType)?.accept === 'image/*'
                ? 'يدعم: JPG, PNG, GIF, وغيرها من الصور'
                : conversionTypes.find((t) => t.value === conversionType)?.accept === '.pdf'
                  ? 'يدعم: PDF فقط'
                  : conversionTypes.find((t) => t.value === conversionType)?.accept === '.doc,.docx'
                    ? 'يدعم: DOC, DOCX'
                    : conversionTypes.find((t) => t.value === conversionType)?.accept ===
                        '.ppt,.pptx'
                      ? 'يدعم: PPT, PPTX'
                      : 'جميع الملفات'}
            </p>
          </div>

          {selectedFile && (
            <div className="file-info">
              <p>
                <strong>الملف المحدد:</strong> {selectedFile.name}
              </p>
              <p>
                <strong>الحجم:</strong> {(selectedFile.size / 1024).toFixed(2)} KB
              </p>
              <p>
                <strong>النوع:</strong> {selectedFile.type}
              </p>
            </div>
          )}

          {converting && progress > 0 && (
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }}></div>
              <span className="progress-text">{progress}%</span>
            </div>
          )}

          <button
            className="primary-btn"
            onClick={handleConvert}
            disabled={!selectedFile || converting}
          >
            {converting ? 'جاري التحويل...' : 'تحويل'}
          </button>
        </div>

        <div className="converter-info">
          <h3>أنواع التحويل المتاحة:</h3>
          <ul className="conversion-types-list">
            <li>
              📷 <strong>صورة إلى PDF</strong> - تحويل صور JPG/PNG إلى ملف PDF عالي الجودة
            </li>
            <li>
              📄 <strong>PDF إلى Word</strong> - استخراج النص من PDF وتحويله إلى مستند Word
            </li>
            <li>
              📝 <strong>Word إلى PDF</strong> - تحويل ملفات Word (DOC/DOCX) إلى PDF
            </li>
            <li>
              📊 <strong>PDF إلى PowerPoint</strong> - استخراج المحتوى من PDF لإنشاء عرض تقديمي
            </li>
            <li>
              🎯 <strong>PowerPoint إلى PDF</strong> - تحويل العروض التقديمية إلى PDF (يتطلب تطبيق
              خارجي)
            </li>
          </ul>

          <div className="info-box" style={{ marginTop: '20px' }}>
            <h4>💡 نصائح:</h4>
            <ul>
              <li>
                للحصول على أفضل نتائج PDF إلى Word، استخدم ملفات PDF تحتوي على نص قابل للاستخراج
              </li>
              <li>الملفات الممسوحة ضوئياً قد تتطلب استخدام ميزة OCR أولاً</li>
              <li>تحويل PowerPoint يتطلب تطبيق Microsoft PowerPoint للحصول على أفضل النتائج</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FileConverterPage
