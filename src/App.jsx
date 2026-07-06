import { useState } from 'react';
import mammoth from 'mammoth';
import { Document,Packer,Paragraph } from 'docx';
import * as pdfjsLib from "pdfjs-dist";
import './App.css';
import { GlobalWorkerOptions } from "pdfjs-dist";

GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

function App() {
  const [sourceLanguage, setSourceLanguage] = useState("English");
  const [targetLanguage, setTargetLanguage] = useState("Vietnamese");
  const [chunks, setChunks] = useState([]);
  const [isTranslating, setisTranslating] = useState(false);
  const [translatedText, setTranslatedText] = useState("");

  const hasFile = chunks.length > 0;
  const isDone = !isTranslating && translatedText.length > 0;

  async function extractTextFromDocx(file) {
    try {
      const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return result.value;
    } catch (error) {
      console.error('Error extracting text from DOCX:', error);
      return '';
    }
  }



  async function extractPdf(file) {
      const buffer = await file.arrayBuffer();

      const pdf = await pdfjsLib.getDocument({
          data: buffer,
      }).promise;

      let text = "";

      for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);

          const content = await page.getTextContent();

          text += content.items
              .map(item => item.str)
              .join(" ");

          text += "\n\n";
      }

      return text;
  }

  function splitIntoChunks(text, maxChars = 4000) {
    const paragraphs = text
        .split(/\n\s*\n/)
        .map(p => p.trim())
        .filter(Boolean);

    const chunks = [];

    let current = "";

    for (const p of paragraphs) {
        if ((current + p).length > maxChars) {
            chunks.push(current.trim());
            current = p + "\n\n";
        } else {
            current += p + "\n\n";
        }
    }

    if (current.trim()) {
        chunks.push(current.trim());
    }

    return chunks;
}

  async function handleUpload(e) {
    const file = e.target.files[0];
    if (file) {
      console.log('File uploaded:', file.name);
      console.log('File type:', file.type);
      let extractedText = '';
      // You can add further processing of the file here
      if (file.type === "application/pdf") {
          // PDF
          extractedText = await extractPdf(file);
          console.log('Extracted text from PDF:', extractedText);
      }

      if (file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
          // DOCX
          extractedText = await extractTextFromDocx(file);
          console.log('Extracted text from DOCX:', extractedText);
      }
      const paragraphs = extractedText.split("\n\n");
      const chunks = splitIntoChunks(extractedText);
      setChunks(chunks);
      // console.log('Extracted paragraphs:', chunks);

    }
  }

  async function handleTranslation() {
    setisTranslating(true);
    
    const translatedChunks = [];
    const BATCH_SIZE = 5;

    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batch = chunks.slice(i, i + BATCH_SIZE);

      const results = await Promise.all(
        batch.map(async (chunk) => {
        try {
          const response = await fetch('/api/translate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              text: chunk,
              sourceLanguage,
              targetLanguage,
            }),
          });

        if (!response.ok) {
          const errorBody = await response.text()  // ← add this
          console.error('API error body:', errorBody)  // 
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.response;
      } catch (error) {
          throw new Error(`Chunk failed: ${chunk.slice(0, 50)}`);
      }
        
      }));
      translatedChunks.push(...results);
    }
    setTranslatedText(translatedChunks.join("\n\n"));
    setisTranslating(false);
  }


  async function downloadTranslatedText() {
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: translatedText.split("\n\n").map(paragraph => new Paragraph(paragraph)),
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "translated_text.docx";
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  return (
    <div className="App-container">
      <h1>Hello, Translate Bot!</h1>
      <div className='container'>
        <label htmlFor='file-upload'>Upload a file: </label>

        <input type='file' 
        id='file-upload' 
        accept='.txt,.pdf,.doc,.docx'
        onChange={handleUpload}
        />
      </div>

      <div className='language-container'>
        <label htmlFor='source-language'>Source Language:</label>
        <select id='source-language' 
        value={sourceLanguage} 
        onChange={(e) => setSourceLanguage(e.target.value)} 
        data-placeholder="Choose a Language...">
          <option value="Afrikaans">Afrikaans</option>
          <option value="Albanian">Albanian</option>
          <option value="Arabic">Arabic</option>
          <option value="Armenian">Armenian</option>
          <option value="Basque">Basque</option>
          <option value="Bengali">Bengali</option>
          <option value="Bulgarian">Bulgarian</option>
          <option value="Catalan">Catalan</option>
          <option value="Cambodian">Cambodian</option>
          <option value="Chinese (Mandarin)">Chinese (Mandarin)</option>
          <option value="Croatian">Croatian</option>
          <option value="Czech">Czech</option>
          <option value="Danish">Danish</option>
          <option value="Dutch">Dutch</option>
          <option value="English">English</option>
          <option value="Estonian">Estonian</option>
          <option value="Fiji">Fiji</option>
          <option value="Finnish">Finnish</option>
          <option value="French">French</option>
          <option value="Georgian">Georgian</option>
          <option value="German">German</option>
          <option value="Greek">Greek</option>
          <option value="Gujarati">Gujarati</option>
          <option value="Hebrew">Hebrew</option>
          <option value="Hindi">Hindi</option>
          <option value="Hungarian">Hungarian</option>
          <option value="Icelandic">Icelandic</option>
          <option value="Indonesian">Indonesian</option>
          <option value="Irish">Irish</option>
          <option value="Italian">Italian</option>
          <option value="Japanese">Japanese</option>
          <option value="Javanese">Javanese</option>
          <option value="Korean">Korean</option>
          <option value="Latin">Latin</option>
          <option value="Latvian">Latvian</option>
          <option value="Lithuanian">Lithuanian</option>
          <option value="Macedonian">Macedonian</option>
          <option value="Malay">Malay</option>
          <option value="Malayalam">Malayalam</option>
          <option value="Maltese">Maltese</option>
          <option value="Maori">Maori</option>
          <option value="Marathi">Marathi</option>
          <option value="Mongolian">Mongolian</option>
          <option value="Nepali">Nepali</option>
          <option value="Norwegian">Norwegian</option>
          <option value="Persian">Persian</option>
          <option value="Polish">Polish</option>
          <option value="Portuguese">Portuguese</option>
          <option value="Punjabi">Punjabi</option>
          <option value="Quechua">Quechua</option>
          <option value="Romanian">Romanian</option>
          <option value="Russian">Russian</option>
          <option value="Samoan">Samoan</option>
          <option value="Serbian">Serbian</option>
          <option value="Slovak">Slovak</option>
          <option value="Slovenian">Slovenian</option>
          <option value="Spanish">Spanish</option>
          <option value="Swahili">Swahili</option>
          <option value="Swedish ">Swedish </option>
          <option value="Tamil">Tamil</option>
          <option value="Tatar">Tatar</option>
          <option value="Telugu">Telugu</option>
          <option value="Thai">Thai</option>
          <option value="Tibetan">Tibetan</option>
          <option value="Tonga">Tonga</option>
          <option value="Turkish">Turkish</option>
          <option value="Ukrainian">Ukrainian</option>
          <option value="Urdu">Urdu</option>
          <option value="Uzbek">Uzbek</option>
          <option value="Vietnamese">Vietnamese</option>
          <option value="Welsh">Welsh</option>
          <option value="Xhosa">Xhosa</option>
        </select>

        <label htmlFor='target-language'>Target Language:</label>
        <select 
        id='target-language' 
        value={targetLanguage} 
        onChange={(e) => setTargetLanguage(e.target.value)} 
        data-placeholder="Choose a Language...">
          <option value="Afrikaans">Afrikaans</option>
          <option value="Albanian">Albanian</option>
          <option value="Arabic">Arabic</option>
          <option value="Armenian">Armenian</option>
          <option value="Basque">Basque</option>
          <option value="Bengali">Bengali</option>
          <option value="Bulgarian">Bulgarian</option>
          <option value="Catalan">Catalan</option>
          <option value="Cambodian">Cambodian</option>
          <option value="Chinese (Mandarin)">Chinese (Mandarin)</option>
          <option value="Croatian">Croatian</option>
          <option value="Czech">Czech</option>
          <option value="Danish">Danish</option>
          <option value="Dutch">Dutch</option>
          <option value="English">English</option>
          <option value="Estonian">Estonian</ option>
          <option value="Fiji">Fiji</option>
          <option value="Finnish">Finnish</option>
          <option value="French">French</option>
          <option value="Georgian">Georgian</option>
          <option value="German">German</option>
          <option value="Greek">Greek</option>
          <option value="Gujarati">Gujarati</option>
          <option value="Hebrew">Hebrew</option>
          <option value="Hindi">Hindi</option>
          <option value="Hungarian">Hungarian</option>
          <option value="Icelandic">Icelandic</option>
          <option value="Indonesian">Indonesian</option>
          <option value="Irish">Irish</option>
          <option value="Italian">Italian</option>
          <option value="Japanese">Japanese</option>
          <option value="Javanese">Javanese</option >
          <option value="Korean">Korean</option>
          <option value="Latin">Latin</option>
          <option value="Latvian">Latvian</option>
          <option value="Lithuanian">Lithuanian</option>
          <option value="Macedonian">Macedonian</option>
          <option value="Malay">Malay</option>
          <option value="Malayalam">Malayalam</option>
          <option value="Maltese">Maltese</option>
          <option value="Maori">Maori</option>
          <option value="Marathi">Marathi</option>
          <option value="Mongolian">Mongolian</option>
          <option value="Nepali">Nepali</option>
          <option value="Norwegian">Norwegian</option>
          <option value="Persian">Persian</option>
          <option value="Polish">Polish</option>
          <option value="Portuguese">Portuguese</option>
          <option value="Punjabi">Punjabi</option>
          <option value="Quechua">Quechua</option>
          <option value="Romanian">Romanian</option>
          <option value="Russian">Russian</option>
          <option value="Samoan">Samoan</option>
          <option value="Serbian">Serbian</option>
          <option value="Slovak">Slovak</option>
          <option value="Slovenian">Slovenian</option>
          <option value="Spanish">Spanish</option>
          <option value="Swahili">Swahili</option>
          <option value="Swedish ">Swedish </option>
          <option value="Tamil">Tamil</option>
          <option value="Tatar">Tatar</option>
          <option value="Telugu">Telugu</option>
          <option value="Thai">Thai</option>
          <option value="Tibetan">Tibetan</option>
          <option value="Tonga">Tonga</option>
          <option value="Turkish">Turkish</option>
          <option value="Ukrainian">Ukrainian</option>
          <option value="Urdu">Urdu</option>
          <option value="Uzbek">Uzbek</option>
          <option value="Vietnamese">Vietnamese</option>
          <option value="Welsh">Welsh</option>
          <option value="Xhosa">Xhosa</option>
        </select>
        <button 
        onClick={handleTranslation} 
        disabled={!hasFile || isTranslating}
        >
          {isTranslating ? "Translating..." : "Translate"}
        </button>
      </div>

      <div className='output-container'>
        <h2>Translated Text:</h2>
        <textarea 
        value={translatedText} 
        readOnly 
        rows={20} 
        cols={80} 
        />
      </div>

      {isDone && (
        <div className='download-container'>
          <button onClick={downloadTranslatedText}>Download Translated Text as DOCX</button>
        </div>
      )}
      


    </div>
  )
}

export default App
