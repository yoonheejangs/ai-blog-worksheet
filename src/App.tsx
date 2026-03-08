import React, { useState, useEffect } from 'react';

// ==============================================================================
// 📢 [선생님 전용] 아래 따옴표 안에 API 키를 넣어주세요. (비워두면 학생이 직접 화면에 입력합니다)
// 이전의 잘못된 키를 지우고 비워두었습니다.
// ==============================================================================
const apiKey = "AIzaSyCRIjlW3XdjMwt5DHvTk7iF06zHb1v6-9Y"; 

// --- Helper: UI Components ---
const Spinner = () => (
  <svg className="animate-spin h-5 w-5 inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

// --- Helper: Simple Markdown to HTML Parser ---
const parseMarkdown = (text) => {
  if (!text) return '';
  let html = text
    .replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold mt-4 mb-2 text-gray-800">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold mt-6 mb-3 text-indigo-700">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold mt-6 mb-4 text-indigo-900">$1</h1>')
    .replace(/\*\*(.*?)\*\*/gim, '<strong class="text-indigo-900 bg-indigo-50 px-1 rounded">$1</strong>')
    .replace(/\*(.*?)\*/gim, '<em class="text-gray-600">$1</em>')
    .replace(/\n/gim, '<br />');
  
  html = html.replace(/\[이미지: (.*?)\]/g, (match, p1) => {
    return `<div class="my-4 p-3 bg-gray-100 border border-gray-300 rounded-lg text-sm text-gray-600 flex items-center gap-2">
      <span class="font-bold text-purple-600">📸 이미지 위치 (프롬프트):</span> <span class="text-gray-500 italic">${p1}</span>
    </div>`;
  });
  return html;
};

// --- Helper: Text File Parser ---
const parsePlanFile = (rawText) => {
  const text = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const extract = (startKeywords, endKeywords) => {
    let startIdx = -1;
    let matchedKw = '';
    
    for (const kw of startKeywords) {
      const idx = text.indexOf(kw);
      if (idx !== -1) {
        startIdx = idx;
        matchedKw = kw;
        break;
      }
    }
    if (startIdx === -1) return '';

    const contentStart = startIdx + matchedKw.length;
    let endIdx = text.length;

    for (const kw of endKeywords) {
      const idx = text.indexOf(kw, contentStart);
      if (idx !== -1 && idx < endIdx) {
        endIdx = idx;
      }
    }

    let val = text.substring(contentStart, endIdx).trim();
    val = val.replace(/^["'\[\]\-=>\s:]+|["'\[\]\s]+$/g, '');
    if (val === '미입력' || val === '') return '';
    
    return val;
  };

  return {
    purpose: extract(['1. 목적 정하기', '1. 목적', '목적 정하기'], ['2. 목표 세우기', '2. 목표', '3. 대상']),
    goals: extract(['2. 목표 세우기', '2. 목표', '목표 세우기'], ['3. 대상 정하기', '3. 대상', '4. 주제']),
    target: extract(['3. 대상 정하기', '3. 대상', '대상 정하기'], ['4. 주제 정하기', '4. 주제', '5. 카테고리']),
    topic: extract(['4. 주제 정하기', '4. 주제', '주제 정하기'], ['5. 카테고리 정하기', '5. 카테고리', '[블로그']),
    categories: extract(['5. 카테고리 정하기', '5. 카테고리', '카테고리 정하기'], ['[블로그명]', '[블로그 주제']),
    blogName: extract(['[블로그명]', '블로그명:', '- 내 블로그의 멋진 이름은?:'], ['[블로그 소개글]', '\n\n', '1.'])
  };
};

// --- Component: SEO Monitor ---
const SeoMonitor = ({ text, keyword, onOptimize, isOptimizing }) => {
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState([]);

  useEffect(() => {
    let newScore = 0;
    let msgs = [];
    const cleanText = text.replace(/\s/g, '');
    const length = cleanText.length;

    if (length > 1000) { newScore += 40; msgs.push({type: 'good', text: '분량 충분 (1000자 이상)'}); }
    else if (length > 500) { newScore += 20; msgs.push({type: 'warn', text: '분량 부족 (목표: 1000자)'}); }
    else { msgs.push({type: 'bad', text: '글이 너무 짧습니다.'}); }

    if (keyword) {
      const safeKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const count = (text.match(new RegExp(safeKeyword, 'g')) || []).length;
      if (count >= 5) { newScore += 30; msgs.push({type: 'good', text: `키워드 반복 충분 (${count}회)`}); }
      else if (count >= 1) { newScore += 10; msgs.push({type: 'warn', text: `키워드 반복 부족 (현재 ${count}회)`}); }
      else { msgs.push({type: 'bad', text: `핵심 키워드 '${keyword}' 없음`}); }
    } else {
      msgs.push({type: 'info', text: '키워드를 입력하면 분석합니다.'});
    }

    if (text.includes('[이미지:')) { newScore += 30; msgs.push({type: 'good', text: '이미지 배치 양호'}); }
    else { msgs.push({type: 'warn', text: '이미지 위치 표시 필요'}); }

    setScore(newScore);
    setFeedback(msgs);
  }, [text, keyword]);

  const getColor = () => {
    if (score >= 80) return 'text-green-700 bg-green-50 border-green-200';
    if (score >= 50) return 'text-yellow-700 bg-yellow-50 border-yellow-200';
    return 'text-red-700 bg-red-50 border-red-200';
  };

  return (
    <div className={`p-5 rounded-2xl border-2 ${getColor()} transition-all duration-300 shadow-sm bg-white`}>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold flex items-center gap-2 text-lg">🏆 SEO 점수</h3>
        <span className="text-3xl font-black">{score}점</span>
      </div>
      <div className="space-y-2 text-sm mb-4">
        {feedback.map((msg, i) => (
          <div key={i} className="flex items-center gap-2 font-medium">
            {msg.type === 'good' && <span className="text-green-600">✅</span>}
            {msg.type === 'warn' && <span className="text-yellow-600">⚠️</span>}
            {msg.type === 'bad' && <span className="text-red-600">❌</span>}
            {msg.type === 'info' && <span className="text-gray-400">ℹ️</span>}
            <span>{msg.text}</span>
          </div>
        ))}
      </div>
      {score < 80 && (
        <button 
          onClick={onOptimize}
          disabled={isOptimizing || !text}
          className="w-full py-2 bg-white border-2 border-current rounded-xl font-bold flex justify-center items-center gap-2 hover:bg-opacity-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isOptimizing ? <Spinner /> : '🔄'} AI로 점수 올리기 (자동 수정)
        </button>
      )}
    </div>
  );
};

// --- Component: Google Imagen Generator (API 적용) ---
const ImageGenerator = ({ text, currentKey, callGemini }) => {
  const [imagePrompts, setImagePrompts] = useState([]);
  const [generatedImages, setGeneratedImages] = useState({});
  const [loadingMap, setLoadingMap] = useState({});

  useEffect(() => {
    const regex = /\[이미지:\s*(.*?)\]/g;
    const matches = [];
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.push(match[1]);
    }
    setImagePrompts(matches);
  }, [text]);

  const generateImage = async (prompt, index) => {
    if (!currentKey) {
      alert("API 키가 없습니다. 화면 상단에 API 키를 먼저 입력해주세요.");
      return;
    }

    setLoadingMap(prev => ({ ...prev, [index]: true }));
    setGeneratedImages(prev => { const newObj = {...prev}; delete newObj[index]; return newObj; });

    try {
      // 1. 프롬프트 다듬기 및 영문 번역 (Imagen은 영어를 가장 정확하게 이해합니다)
      let finalPrompt = prompt;
      if (callGemini) {
        try {
          finalPrompt = await callGemini(`Translate the following image description to a highly detailed English prompt for an AI image generator. Output ONLY the English text, no quotes: ${prompt}`);
        } catch (e) {
          console.warn("Translation failed", e);
        }
      }
      
      const enhancedPrompt = `${finalPrompt.trim()}, photorealistic, 4k resolution, highly detailed`;

      // 2. Google Imagen 4.0 API 호출
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${currentKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: { prompt: enhancedPrompt },
          parameters: { sampleCount: 1 } // 1장의 이미지만 요청
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error?.message || `서버 에러 (${response.status})`);
      }

      const result = await response.json();
      
      // 3. 반환된 Base64 데이터를 화면에 렌더링하기 위한 URL로 변환
      if (result.predictions && result.predictions.length > 0) {
        const base64Data = result.predictions[0].bytesBase64Encoded;
        const imageUrl = `data:image/png;base64,${base64Data}`;
        
        setGeneratedImages(prev => ({ ...prev, [index]: imageUrl }));
      } else {
        throw new Error("이미지 데이터가 생성되지 않았습니다.");
      }
      
    } catch (e) {
      console.error("Imagen API Error:", e);
      alert(`그림 생성에 실패했습니다.\n상세 이유: ${e.message}`);
    } finally {
      setLoadingMap(prev => ({ ...prev, [index]: false }));
    }
  };

  return (
    <div className="bg-white p-5 rounded-2xl shadow-lg border border-gray-100">
       <h3 className="font-bold text-gray-800 flex items-center gap-2 mb-2 text-lg">
         🎨 구글 이마젠(Imagen) 그림 생성
       </h3>
       <p className="text-xs text-gray-500 mb-4 bg-gray-50 p-2 rounded border border-gray-100">
         본문의 [이미지: ...] 태그를 추출하여 고품질 이미지를 그립니다.
       </p>
       
       {imagePrompts.length === 0 ? (
         <div className="text-center py-6 text-gray-400 bg-gray-50 rounded-xl border-dashed border-2 border-gray-200">
           <p className="text-sm">이미지 태그를 넣으면 목록이 나타납니다.</p>
         </div>
       ) : (
         <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
           {imagePrompts.map((prompt, index) => (
             <div key={index} className="border border-gray-200 rounded-xl p-3 bg-gray-50">
               <div className="flex flex-col mb-2 gap-1">
                 <span className="text-xs font-bold text-purple-700 bg-purple-100 px-2 py-1 rounded-full whitespace-nowrap w-fit">그림 {index + 1}</span>
                 <p className="text-xs text-gray-500 italic truncate" title={prompt}>{prompt}</p>
               </div>
               
               <div className="relative">
                 {/* 이미지를 그리는 동안 덮어씌워질 로딩창 */}
                 {loadingMap[index] && (
                    <div className="absolute inset-0 bg-white/90 z-10 flex flex-col items-center justify-center rounded-lg border border-gray-200 min-h-[8rem]">
                       <Spinner /> 
                       <span className="text-xs font-bold text-indigo-600 mt-2 animate-pulse">구글 AI가 그림을 그리고 있어요...</span>
                    </div>
                 )}

                 {generatedImages[index] ? (
                   <div className="relative group rounded-lg overflow-hidden border border-gray-200 min-h-[8rem] bg-gray-200">
                     <img 
                       src={generatedImages[index]} 
                       alt="Generated" 
                       className="w-full h-auto object-cover" 
                     />
                     <a href={generatedImages[index]} download={`blog_image_${index+1}.png`} target="_blank" rel="noreferrer" className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition text-white font-bold gap-2 cursor-pointer text-sm">
                       ⬇️ 다운로드
                     </a>
                   </div>
                 ) : (
                   <button 
                     onClick={() => generateImage(prompt, index)} 
                     disabled={loadingMap[index]} 
                     className="w-full py-2 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
                   >
                     ✨그림 그리기
                   </button>
                 )}
               </div>
             </div>
           ))}
         </div>
       )}
    </div>
  );
};

// --- Main App Component ---
const App = () => {
  const [userApiKey, setUserApiKey] = useState(apiKey); 
  const [step, setStep] = useState(1);
  const [isStyleLoaded, setIsStyleLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(""); 

  const [planData, setPlanData] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [calendar, setCalendar] = useState([]);
  
  const [selectedTopic, setSelectedTopic] = useState('');
  const [keywords, setKeywords] = useState('');
  const [content, setContent] = useState('');
  const [viewMode, setViewMode] = useState('write'); 
  const [isOptimizing, setIsOptimizing] = useState(false);

  const isTeacherKeyProvided = apiKey && apiKey.trim().length > 0;
  const currentKey = isTeacherKeyProvided ? apiKey : userApiKey;

  // Load Tailwind CSS safely
  useEffect(() => {
    if (document.querySelector('script[src="https://cdn.tailwindcss.com"]')) {
      setIsStyleLoaded(true);
      return;
    }
    const script = document.createElement('script');
    script.src = "https://cdn.tailwindcss.com";
    script.onload = () => setTimeout(() => setIsStyleLoaded(true), 100);
    script.onerror = () => setIsStyleLoaded(true);
    document.head.appendChild(script);
  }, []);

  // 🚀 [API 통신 및 오류 극복 로직]
  const callGemini = async (prompt) => {
    setErrorMessage(""); 
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    
    // API 키 버전에 상관없이 작동하도록, 최신 모델부터 구버전(pro) 모델까지 순차적으로 시도합니다.
    const modelsToTry = [
      "gemini-2.5-flash-preview-09-2025",
      "gemini-2.5-flash", 
      "gemini-1.5-flash"
    ];

    let lastErrorMsg = "";

    for (const model of modelsToTry) {
      let delay = 1000;
      for (let i = 0; i < 3; i++) { // 최대 3번 재시도
        try {
          const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${currentKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
          });
          
          if (response.ok) {
            const data = await response.json();
            const textResult = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (textResult) return textResult;
          } else {
            const errData = await response.json().catch(() => ({}));
            lastErrorMsg = errData.error?.message || response.statusText;
            
            // 권한 없음(404) 에러면 바로 다음 구버전 모델로 넘어감
            if (response.status === 404) break; 
            
            // 키 오류(400)면 재시도 없이 즉시 중단
            if (response.status === 400 && lastErrorMsg.toLowerCase().includes("api key")) {
              throw new Error("입력하신 API 키가 올바르지 않습니다. 다시 확인해주세요.");
            }
          }
        } catch (error) {
          lastErrorMsg = error.message;
          if (lastErrorMsg.includes("API 키가 올바르지 않습니다")) throw error;
        }
        await sleep(delay);
        delay *= 2;
      }
    }
    
    throw new Error(`AI와 연결할 수 없습니다. 잠시 후 다시 시도해주세요. (상세: ${lastErrorMsg})`);
  };

  // Step 1: Handle File Upload
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setErrorMessage("");

    const attemptParse = (text) => {
      const parsed = parsePlanFile(text);
      if (parsed.purpose || parsed.goals || parsed.target || parsed.topic || parsed.blogName) {
        return parsed;
      }
      return null;
    };

    const readerUtf8 = new FileReader();
    readerUtf8.onload = (event) => {
      const textUtf8 = event.target.result;
      const parsedUtf8 = attemptParse(textUtf8);

      if (parsedUtf8) {
        setPlanData(parsedUtf8); 
      } else {
        const readerEuc = new FileReader();
        readerEuc.onload = (e) => {
          const textEuc = e.target.result;
          const parsedEuc = attemptParse(textEuc);
          if (parsedEuc) {
            setPlanData(parsedEuc);
          } else {
            setErrorMessage("기획서 양식을 찾을 수 없습니다. 제공된 워크시트 양식대로 작성했는지 확인해주세요.");
          }
        };
        readerEuc.readAsText(file, 'euc-kr');
      }
    };
    readerUtf8.readAsText(file, 'utf-8');
  };

  // Step 2: Analyze Plan
  const handleAnalyzePlan = async () => {
    if (!currentKey) {
      setErrorMessage("API 키를 먼저 화면 상단에 입력해주세요!");
      return;
    }
    setIsLoading(true);
    setErrorMessage("");
    const prompt = `
    다음은 학생이 작성한 블로그 기획안입니다. 이 기획안을 분석하여 '잘한 점' 3가지와 '보완하면 좋을 점' 3가지를 정리해주세요. 
    학생에게 말하듯 친절하고 격려하는 어조로 작성해주세요.
    
    [기획안]
    - 블로그명: ${planData.blogName || '미정'}
    - 목적: ${planData.purpose}
    - 목표: ${planData.goals}
    - 타겟: ${planData.target}
    - 주제: ${planData.topic}
    - 카테고리: ${planData.categories}
    `;
    try {
      const result = await callGemini(prompt);
      setAiAnalysis(result);
      setStep(2);
    } catch (e) { 
      setErrorMessage(e.message); 
    }
    finally { setIsLoading(false); }
  };

  // Step 3: Generate Calendar
  const handleGenerateCalendar = async () => {
    setIsLoading(true);
    setErrorMessage("");
    const prompt = `
    다음 블로그 기획안을 바탕으로, 앞으로 블로그에 올리면 좋을 '블로그 포스팅 제목' 5개를 추천해주세요.
    클릭을 유도할 수 있는 매력적인 제목이어야 합니다.
    [매우 중요] 앞뒤에 어떠한 부가 설명이나 인사말도 하지 말고, 오직 JSON 배열(Array) 형태로만 출력해주세요.
    예시: ["제목1", "제목2", "제목3", "제목4", "제목5"]

    [기획안]
    - 타겟: ${planData.target}
    - 핵심 주제: ${planData.topic}
    `;
    try {
      let result = await callGemini(prompt);
      const jsonMatch = result.match(/\[[\s\S]*\]/);
      
      if (!jsonMatch) {
        throw new Error("AI가 제목 리스트를 올바른 형식으로 만들지 못했습니다. 다시 시도해주세요.");
      }
      
      const titles = JSON.parse(jsonMatch[0]);
      setCalendar(titles);
      setStep(3);
    } catch (e) { 
      setErrorMessage(e.message);
    }
    finally { setIsLoading(false); }
  };

  // Move to Step 4
  const selectTopicAndProceed = (topic) => {
    setSelectedTopic(topic);
    setKeywords(topic.split(' ')[0] || ''); 
    setStep(4);
  };

  // Step 4: Auto-Generate Post
  const handleGeneratePost = async () => {
    if (!selectedTopic) {
      setErrorMessage("주제를 먼저 선택해주세요.");
      return;
    }
    setIsLoading(true);
    setErrorMessage("");
    setViewMode('write');
    
    const prompt = `
    역할: 친절하고 따뜻한 블로그 글쓰기 전문가
    주제: ${selectedTopic}
    필수 키워드: ${keywords}
    타겟 독자: ${planData?.target || '일반인'}
    블로그 목적: ${planData?.purpose || '정보 공유'}
    
    요청사항:
    1. 글의 톤앤매너: 친근함, 이모지 적당히 사용, '~해요' 체 사용.
    2. 중요한 단어는 **굵게** 표시.
    3. 소제목은 ### 으로 표시.
    4. **[매우 중요] 글 중간중간 내용에 어울리는 그림 위치를 표시할 것.** 최소 3개 이상 작성. 태그 안의 묘사는 무조건 영어(English)로 작성.
       예시: [이미지: A highly detailed photo of a beautiful garden]
    5. 전체 분량은 1000자 내외로 풍성하게 작성.
    6. 글 마지막에 관련된 인기 해시태그 10개 작성.
    `;
    try {
      const result = await callGemini(prompt);
      setContent(result);
    } catch (e) { 
      setErrorMessage(e.message); 
    }
    finally { setIsLoading(false); }
  };

  // Step 4: SEO Optimize
  const handleSeoOptimize = async () => {
    if (!content) return;
    setIsOptimizing(true);
    setErrorMessage("");
    const prompt = `
    다음 블로그 글을 수정하여 내용을 더 풍성하게 만들어주세요.
    
    [수정 목표]
    1. 키워드 "${keywords}" 5회 이상 자연스럽게 추가.
    2. 전체 분량 1500자 이상으로 내용 확장 및 살붙이기.
    3. [이미지: (English description)] 태그 3개 이상 유지 또는 추가 (무조건 영어 묘사).
    4. 해시태그 10개 포함.
    
    [원본 글]
    ${content}
    `;
    try {
      const result = await callGemini(prompt);
      setContent(result);
      alert("✨ 내용이 더 풍성하고 멋지게 다듬어졌습니다!");
    } catch (e) { 
      setErrorMessage(e.message); 
    }
    finally { setIsOptimizing(false); }
  };

  const copyToClipboard = () => {
    const htmlContent = parseMarkdown(content);
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const textBlob = new Blob([content], { type: 'text/plain' });
    const data = [new ClipboardItem({ 'text/html': blob, 'text/plain': textBlob })];
    navigator.clipboard.write(data).then(() => alert("✨ 블로그 글이 복사되었습니다! 블로그에 붙여넣기 하세요.")).catch(() => alert("복사 실패"));
  };

  if (!isStyleLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <Spinner />
        <p className="text-gray-500 font-medium">수업 환경을 준비하고 있습니다...</p>
      </div>
    );
  }

  // UI: Progress Stepper
  const Stepper = () => (
    <div className="max-w-4xl mx-auto mb-10 flex items-center justify-between relative px-4">
      <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-1 bg-gray-200 z-0 rounded-full"></div>
      <div className="absolute left-0 top-1/2 transform -translate-y-1/2 h-1 bg-indigo-500 z-0 rounded-full transition-all duration-500" style={{ width: `${((step - 1) / 3) * 100}%` }}></div>
      
      {[
        { id: 1, label: '기획서 업로드', icon: '📤' },
        { id: 2, label: 'AI 분석', icon: '🧠' },
        { id: 3, label: '주제 뽑기', icon: '📅' },
        { id: 4, label: '콘텐츠 완성', icon: '✍️' }
      ].map((s) => (
        <div key={s.id} className="relative z-10 flex flex-col items-center">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center border-4 font-bold transition-all duration-300 text-xl ${step >= s.id ? 'bg-indigo-600 border-indigo-200 text-white' : 'bg-white border-gray-200 text-gray-400'}`}>
            {s.icon}
          </div>
          <span className={`mt-2 text-xs md:text-sm font-bold absolute top-14 whitespace-nowrap ${step >= s.id ? 'text-indigo-900' : 'text-gray-400'}`}>{s.label}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans p-4 md:p-8 pb-20 animate-fade-in">
      <header className="max-w-7xl mx-auto mb-12 text-center">
        <h1 className="text-3xl md:text-4xl font-extrabold text-indigo-900 flex items-center justify-center gap-3">
          📖 AI와 함께하는 나만의 콘텐츠 만들기
        </h1>
        <p className="text-gray-600 mt-3 font-medium text-lg">기획부터 작성, 그림까지 4단계로 인플루언서에 도전하세요.</p>
        
        {!isTeacherKeyProvided && step === 1 && (
          <div className="mt-6 max-w-md mx-auto bg-white p-4 rounded-xl shadow-sm border border-indigo-100 flex items-center gap-3 text-left">
            <span className="text-2xl">🔑</span>
            <input 
              type="password" 
              value={userApiKey} 
              onChange={(e) => setUserApiKey(e.target.value)} 
              placeholder="구글 API 키를 여기에 붙여넣으세요" 
              className="flex-1 bg-transparent outline-none text-sm font-mono"
            />
          </div>
        )}
      </header>

      <Stepper />

      <main className="max-w-5xl mx-auto mt-16">
        
        {/* Error Display Area */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-3 animate-fade-in">
            <span className="text-xl">⚠️</span>
            <div>
              <h4 className="font-bold">앗, 오류가 발생했어요!</h4>
              <p className="text-sm mt-1">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* STEP 1: Upload */}
        {step === 1 && (
          <div className="bg-white p-8 md:p-12 rounded-3xl shadow-xl border border-gray-100 text-center animate-fade-in">
             <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl">
               📄
             </div>
             <h2 className="text-2xl font-bold text-gray-800 mb-2">기획서 파일 업로드</h2>
             <p className="text-gray-500 mb-8">작성하신 메모장(.txt) 파일을 화면에 올려주세요.</p>
             
             {!planData ? (
               <div className="relative inline-block">
                 <input type="file" accept=".txt" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"/>
                 <button className="bg-indigo-600 text-white px-8 py-4 rounded-xl font-bold shadow-lg hover:bg-indigo-700 hover:scale-105 transition-all flex items-center gap-2">
                   📤 파일 선택하기
                 </button>
               </div>
             ) : (
               <div className="bg-green-50 border border-green-200 p-6 rounded-2xl mb-8 text-left">
                 <div className="flex items-center gap-2 text-green-700 font-bold mb-4">
                   ✅ 기획서 내용을 성공적으로 읽었습니다!
                 </div>
                 <ul className="text-sm text-gray-700 space-y-2 mb-6">
                   <li><strong>내 블로그명:</strong> {planData.blogName || '미입력'}</li>
                   <li><strong>읽어줄 사람(타겟):</strong> {planData.target || '미입력'}</li>
                   <li><strong>나의 주제:</strong> {planData.topic || '미입력'}</li>
                 </ul>
                 <button 
                   onClick={handleAnalyzePlan} 
                   disabled={isLoading} 
                   className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold shadow-md hover:bg-indigo-700 transition flex items-center justify-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
                 >
                   {isLoading ? <Spinner /> : '🧠'} AI 선생님께 조언 듣기
                 </button>
               </div>
             )}
          </div>
        )}

        {/* STEP 2: Analysis */}
        {step === 2 && (
          <div className="bg-white p-8 md:p-12 rounded-3xl shadow-xl border border-gray-100 animate-fade-in">
             <h2 className="text-2xl font-bold text-indigo-900 mb-6 flex items-center gap-2">
               🧠 AI 비서의 다정한 조언
             </h2>
             <div className="prose prose-indigo max-w-none text-gray-700 leading-relaxed bg-indigo-50/50 p-6 rounded-2xl border border-indigo-100 mb-8 whitespace-pre-wrap">
               {aiAnalysis}
             </div>
             <div className="flex justify-end">
               <button onClick={handleGenerateCalendar} disabled={isLoading} className="bg-indigo-600 text-white px-8 py-4 rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition flex items-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed">
                 {isLoading ? <Spinner /> : '다음 단계: 추천 글 제목 받기'} ➡️
               </button>
             </div>
          </div>
        )}

        {/* STEP 3: Calendar */}
        {step === 3 && (
          <div className="bg-white p-8 md:p-12 rounded-3xl shadow-xl border border-gray-100 animate-fade-in">
             <h2 className="text-2xl font-bold text-indigo-900 mb-2 flex items-center gap-2">
               📋 오늘의 글 주제 고르기
             </h2>
             <p className="text-gray-500 mb-8">기획안을 바탕으로 AI가 뽑아낸 매력적인 제목들입니다. 오늘 쓰고 싶은 글을 하나 선택하세요!</p>
             
             <div className="grid gap-4 mb-8">
               {calendar.map((title, idx) => (
                 <button key={idx} onClick={() => selectTopicAndProceed(title)} className="text-left bg-white border-2 border-indigo-50 p-6 rounded-2xl hover:border-indigo-500 hover:shadow-md transition-all group flex items-center justify-between">
                   <span className="font-bold text-gray-800 text-lg group-hover:text-indigo-700">{idx+1}. {title}</span>
                   <span className="text-gray-300 group-hover:text-indigo-500 text-2xl">✍️</span>
                 </button>
               ))}
             </div>
          </div>
        )}

        {/* STEP 4: Editor & Tools */}
        {step === 4 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in max-w-7xl mx-auto">
            
            {/* Left: Tools */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-6 rounded-3xl shadow-lg text-white">
                <h3 className="font-bold mb-4 flex items-center gap-2">✒️ 내가 선택한 주제</h3>
                <p className="text-lg font-extrabold bg-white/20 p-4 rounded-xl mb-4 leading-snug">{selectedTopic}</p>
                <input 
                  value={keywords} onChange={(e) => setKeywords(e.target.value)}
                  placeholder="꼭 들어갔으면 하는 단어 (예: 산책, 힐링)" 
                  className="w-full bg-white/10 border border-white/30 rounded-xl p-3 text-sm text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white mb-4"
                />
                <button onClick={handleGeneratePost} disabled={isLoading} className="w-full py-3 bg-white text-indigo-700 rounded-xl font-bold shadow-md hover:bg-gray-50 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                  {isLoading ? <Spinner /> : '✨'} AI 자동 글쓰기 시작
                </button>
              </div>

              <SeoMonitor text={content} keyword={keywords.split(',')[0]} onOptimize={handleSeoOptimize} isOptimizing={isOptimizing} />
              {/* 이미지 제너레이터에 현재 사용중인 API 키(currentKey)와 번역 함수 전달 */}
              <ImageGenerator text={content} callGemini={callGemini} currentKey={currentKey} />
            </div>

            {/* Right: Editor */}
            <div className="lg:col-span-8">
              <div className="bg-white rounded-3xl shadow-xl h-[800px] flex flex-col border border-gray-100 overflow-hidden relative">
                <div className="flex justify-between items-center px-6 py-4 bg-gray-50 border-b border-gray-200">
                  <div className="flex gap-2 bg-gray-200 p-1 rounded-lg">
                    <button onClick={() => setViewMode('write')} className={`px-4 py-2 rounded-md font-bold text-sm transition ${viewMode === 'write' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>✒️ 글 수정하기</button>
                    <button onClick={() => setViewMode('preview')} className={`px-4 py-2 rounded-md font-bold text-sm transition ${viewMode === 'preview' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>💻 완성본 보기</button>
                  </div>
                  {viewMode === 'preview' && (
                    <button onClick={copyToClipboard} className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-indigo-700 transition shadow-md">
                      📋 복사해서 블로그에 붙여넣기
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-hidden relative">
                  {viewMode === 'write' ? (
                    <textarea 
                      className="w-full h-full p-8 text-lg leading-relaxed text-gray-800 focus:outline-none resize-none font-sans"
                      placeholder="좌측의 'AI 자동 글쓰기 시작' 버튼을 눌러보세요!"
                      value={content} onChange={(e) => setContent(e.target.value)}
                    />
                  ) : (
                    <div className="w-full h-full p-8 overflow-y-auto prose prose-lg max-w-none bg-white" dangerouslySetInnerHTML={{ __html: parseMarkdown(content) }}/>
                  )}
                  
                  {isLoading && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 animate-fade-in">
                      <Spinner />
                      <h3 className="text-xl font-bold text-indigo-900 mt-4 mb-2">AI가 열심히 글을 쓰고 있어요...</h3>
                      <p className="text-gray-500 text-sm">잠시만 기다려주세요 (최대 10~20초 소요)</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

      </main>
    </div>
  );
};

export default App;