import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, onSnapshot, setDoc, getDoc, updateDoc, FieldPath } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Music, Calendar, BookOpen, Image as ImageIcon, Heart, Youtube, Instagram,
  ChevronRight, ChevronLeft, X, CheckCircle2, XCircle, Lock,
  Sun, UserPlus, Trash2, Edit3, BarChart3, AlertTriangle,
  Download, Award, Send, Camera, Phone, Cake, Globe, Loader2, Settings,
  Gamepad2, Trophy, RotateCcw, Clock, ShieldCheck, Users, Gift, Play, Plus, Check,
  Bell, Megaphone, Keyboard
} from 'lucide-react';
import { requestAndSaveFcmToken, listenForegroundMessages } from './fcm';

// ==========================================
// 1. 온양장로교회 & 클라우드 연동 설정
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyD3P1V9bvJq9Q2WZRL6EdwLuepn2EdoLG0",
  authDomain: "onyang-ea7b1.firebaseapp.com",
  projectId: "onyang-ea7b1",
  storageBucket: "onyang-ea7b1.firebasestorage.app",
  messagingSenderId: "789635766409",
  appId: "1:789635766409:web:fc1570c88716463ac7ce58",
  measurementId: "G-6F5QVQ18EG"
};

const CLOUDINARY_CLOUD_NAME = "epaiyax7";
const CLOUDINARY_UPLOAD_PRESET = "pfcnsjfr";

const CHURCH_LINKS = {
  homepage: "https://www.oych.org/",
  youtube: "https://www.youtube.com/@oychurch",
  instagram: "https://www.instagram.com/do_bbyyyyyyyyy?exln=N2hwc2FjZ2NsYjI4",
  praisePin: "2222",   // 찬양팀 학생 전용
  officerPin: "2468"   // 학생 임원 전용
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const ADMIN_EMAIL = 'onyang@onyang.local'; // 교사 공용 계정

const PUBLIC_DOC_REF = doc(db, "onyang_youth", "main_data");
const PRIVATE_DOC_REF = doc(db, "onyang_youth", "private_admin_data");

const CLASS_DISPLAY_ORDER = ['m1', 'h1', 'm2', 'h2', 'm3', 'h3'];
const CLASS_SEQUENTIAL_ORDER = ['m1', 'm2', 'm3', 'h1', 'h2', 'h3'];

// ==========================================
// 2. 교회력 6대 절기
// ==========================================
const SEASONS = {
  creation: {
    name: '창조절',
    colorName: '초록',
    bannerGradient: 'from-emerald-600 via-teal-600 to-green-700',
    pageBg: 'from-emerald-50/90 via-teal-50/40 to-slate-50',
    outerBg: 'bg-emerald-50/50',
    badgeBg: 'bg-emerald-950/30 text-emerald-50 border-emerald-200/40',
    accentText: 'text-emerald-700',
    accentBg: 'bg-emerald-600',
    softBg: 'bg-emerald-50',
    effect: null
  },
  advent: {
    name: '대림절',
    colorName: '보라',
    bannerGradient: 'from-purple-700 via-indigo-700 to-violet-800',
    pageBg: 'from-purple-100/80 via-indigo-50/50 to-slate-50',
    outerBg: 'bg-purple-50/60',
    badgeBg: 'bg-purple-950/30 text-purple-100 border-purple-200/40',
    accentText: 'text-purple-700',
    accentBg: 'bg-purple-700',
    softBg: 'bg-purple-50',
    effect: 'snow'
  },
  christmas: {
    name: '성탄절',
    colorName: '흰색',
    bannerGradient: 'from-amber-500 via-yellow-600 to-amber-700',
    pageBg: 'from-amber-50/90 via-yellow-50/50 to-white',
    outerBg: 'bg-amber-50/60',
    badgeBg: 'bg-amber-950/30 text-amber-50 border-amber-200/50',
    accentText: 'text-amber-700',
    accentBg: 'bg-amber-600',
    softBg: 'bg-amber-50',
    effect: 'snow'
  },
  epiphany: {
    name: '주현절',
    colorName: '흰색',
    bannerGradient: 'from-slate-500 via-slate-600 to-slate-700',
    pageBg: 'from-slate-100/90 via-slate-50/50 to-white',
    outerBg: 'bg-slate-100/60',
    badgeBg: 'bg-slate-950/30 text-slate-50 border-slate-200/40',
    accentText: 'text-slate-600',
    accentBg: 'bg-slate-500',
    softBg: 'bg-slate-100',
    effect: null
  },
  lent: {
    name: '사순절',
    colorName: '보라',
    bannerGradient: 'from-purple-900 via-violet-900 to-slate-900',
    pageBg: 'from-purple-50/80 via-violet-50/40 to-slate-50',
    outerBg: 'bg-purple-50/40',
    badgeBg: 'bg-purple-950/35 text-purple-100 border-purple-200/40',
    accentText: 'text-purple-900',
    accentBg: 'bg-purple-900',
    softBg: 'bg-purple-50',
    effect: null
  },
  pentecost: {
    name: '성령강림절',
    colorName: '빨강',
    bannerGradient: 'from-red-600 via-rose-600 to-red-700',
    pageBg: 'from-red-50/90 via-rose-50/40 to-slate-50',
    outerBg: 'bg-red-50/50',
    badgeBg: 'bg-red-950/30 text-red-50 border-red-200/40',
    accentText: 'text-red-700',
    accentBg: 'bg-red-600',
    softBg: 'bg-red-50',
    effect: 'dove'
  }
};

// ==========================================
// 3. 매일 바뀌는 감성 자연 풍경 7종 & 한국어 성경 구절 줄바꿈 헬퍼
// ==========================================
const VERSE_CARD_BACKGROUNDS = [
  {
    img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
    grad: 'linear-gradient(180deg, #1e3a5f 0%, #4a7c9b 100%)'
  },
  {
    img: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80',
    grad: 'linear-gradient(180deg, #143d29 0%, #2d6a4f 100%)'
  },
  {
    img: 'https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=900&q=80',
    grad: 'linear-gradient(180deg, #164e63 0%, #0e7490 100%)'
  },
  {
    img: 'https://images.unsplash.com/photo-1507502707541-f369a3b18502?auto=format&fit=crop&w=900&q=80',
    grad: 'linear-gradient(180deg, #7c2d12 0%, #b45309 100%)'
  },
  {
    img: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=900&q=80',
    grad: 'linear-gradient(180deg, #0f172a 0%, #312e81 100%)'
  },
  {
    img: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80',
    grad: 'linear-gradient(180deg, #1e293b 0%, #475569 100%)'
  },
  {
    img: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
    grad: 'linear-gradient(180deg, #3f6212 0%, #65a30d 100%)'
  }
];

function formatKoreanVerseLines(rawText) {
  const cleaned = (rawText || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (rawText.includes('\n')) {
    return rawText.split('\n').map((s) => s.trim()).filter(Boolean);
  }

  const words = cleaned.split(' ');
  const totalLen = cleaned.length;

  let targetLines = 3;
  if (totalLen <= 26) targetLines = 2;
  else if (totalLen <= 56) targetLines = 3;
  else targetLines = 4;

  if (words.length <= targetLines) return words;

  const clauseEndRegex = /(위하여|하리라|되리라|있으리라|하노라|이니라|함이니라|것이라|것이요|말지어다|하시고|주시리라|없으리로다|가느니라|받으라|행하라|사랑하라|지키라|기뻐하라|감사하라|기도하라|믿으라|오라|살리라|이루리라|지으셨으니|주셨으니|얻게|하도록|함이라|됨이라|지로다|리로다|도다|고|며|니|면|서|로|에|의|은|는|이|가|을|를)[,.]?$/;

  const idealLineLen = totalLen / targetLines;
  const lines = [];
  let currentWords = [];
  let currentLen = 0;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const remainingWords = words.length - i;
    const remainingLines = targetLines - lines.length;

    currentWords.push(w);
    currentLen += (currentWords.length > 1 ? 1 : 0) + w.length;

    if (remainingLines <= 1) continue;

    if (remainingWords - 1 <= remainingLines - 1) {
      lines.push(currentWords.join(' '));
      currentWords = [];
      currentLen = 0;
      continue;
    }

    const isClauseEnd = clauseEndRegex.test(w);
    const minAcceptLen = idealLineLen * 0.72;
    const maxAcceptLen = idealLineLen * 1.24;

    if ((isClauseEnd && currentLen >= minAcceptLen) || currentLen >= maxAcceptLen) {
      if (i === words.length - 2) continue;
      lines.push(currentWords.join(' '));
      currentWords = [];
      currentLen = 0;
    }
  }

  if (currentWords.length > 0) {
    if (lines.length > 0 && currentWords.length === 1 && currentWords[0].length <= 4) {
      lines[lines.length - 1] += ' ' + currentWords[0];
    } else {
      lines.push(currentWords.join(' '));
    }
  }

  return lines;
}

// ==========================================
// 4. 오늘의 말씀 100선
// ==========================================
const DAILY_VERSES = [
  { verse: "너희도 성령 안에서 하나님이 거하실 처소가 되기 위하여 그리스도 예수 안에서 함께 지어져 가느니라", ref: "에베소서 2:22", note: "우리 청소년부 한 사람 한 사람이 모여 아름다운 하나님의 집을 이루어 갑니다." },
  { verse: "네 시작은 미약하였으나 네 나중은 심히 창대하리라", ref: "욥기 8:7", note: "오늘의 작은 발걸음이 내일의 큰 은혜로 이어집니다." },
  { verse: "누구든지 네 연소함을 업신여기지 못하게 하고 오직 말과 행실과 사랑과 믿음과 정절에 있어서 믿는 자에게 본이 되어", ref: "디모데전서 4:12", note: "학교와 가정에서 빛과 소금으로 살아가는 청소년부를 응원합니다." },
  { verse: "여호와는 나의 목자시니 내게 부족함이 없으리로다", ref: "시편 23:1", note: "주님이 우리의 길을 가장 선하게 인도하십니다." },
  { verse: "두려워하지 말라 내가 너와 함께 함이라 놀라지 말라 나는 네 하나님이 됨이라", ref: "이사야 41:10", note: "시험과 진로 앞에서도 주님이 너의 손을 꼭 붙잡고 계십니다." },
  { verse: "너희는 세상의 빛이라 산 위에 있는 동네가 숨겨지지 못할 것이요", ref: "마태복음 5:14", note: "여러분이 머무는 자리가 주님의 사랑으로 환해지길 기도합니다." },
  { verse: "항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라", ref: "데살로니가전서 5:16-18", note: "오늘 하루 감사의 제목 하나를 찾아 하나님께 고백해 보세요." },
  { verse: "내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라", ref: "빌립보서 4:13", note: "내 힘이 아닌 주님이 주시는 힘으로 오늘을 살아갑니다." },
  { verse: "너는 마음을 다하여 여호와를 신뢰하고 네 명철을 의지하지 말라", ref: "잠언 3:5", note: "내 생각보다 크신 하나님의 계획을 신뢰하며 나아가요." },
  { verse: "너는 범사에 그를 인정하라 그리하면 네 길을 지도하시리라", ref: "잠언 3:6", note: "작은 선택의 순간마다 하나님께 먼저 여쭤보는 하루가 되길 바랍니다." },
  { verse: "주의 말씀은 내 발에 등이요 내 길에 빛이니이다", ref: "시편 119:105", note: "어디로 가야 할지 막막할 때 말씀이 가장 정확한 내비게이션이 됩니다." },
  { verse: "강하고 담대하라 두려워하지 말며 놀라지 말라 네가 어디로 가든지 네 하나님 여호와가 너와 함께 하느니라", ref: "여호수아 1:9", note: "혼자라고 느껴질 때도 하나님은 단 한 순간도 너를 떠나지 않으십니다." },
  { verse: "수고하고 무거운 짐 진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라", ref: "마태복음 11:28", note: "학업과 관계의 무거운 마음을 주님 앞에 내려놓고 참된 쉼을 얻으세요." },
  { verse: "너희 염려를 다 주께 맡기라 이는 그가 너희를 돌보심이라", ref: "베드로전서 5:7", note: "혼자 끙끙 앓던 걱정들을 기도로 주님께 올려드리는 하루가 되자!" },
  { verse: "아무 것도 염려하지 말고 다만 모든 일에 기도와 간구로, 너희 구할 것을 감사함으로 하나님께 아뢰라", ref: "빌립보서 4:6", note: "불안한 마음이 들 때마다 기도의 자리로 나아가 보세요." },
  { verse: "그리하면 모든 지각에 뛰어난 하나님의 평강이 그리스도 예수 안에서 너희 마음과 생각을 지키시리라", ref: "빌립보서 4:7", note: "세상이 줄 수 없는 평안이 오늘 너의 마음을 가득 채우길 축복합니다." },
  { verse: "오직 여호와를 앙망하는 자는 새 힘을 얻으리니 독수리가 날개치며 올라감 같을 것이요", ref: "이사야 40:31", note: "지치고 피곤한 일상 속에서 하늘로부터 오는 새 힘을 공급받으세요." },
  { verse: "사람이 마음으로 자기의 길을 계획할지라도 그의 걸음을 인도하시는 이는 여호와시니라", ref: "잠언 16:9", note: "열심히 준비하되 결과는 선하신 하나님께 맡기는 지혜를 배워요." },
  { verse: "너의 행사를 여호와께 맡기라 그리하면 네가 경영하는 것이 이루어지리라", ref: "잠언 16:3", note: "오늘 해야 할 공부와 일들을 주님께 맡기며 시작해 보세요." },
  { verse: "하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 그를 믿는 자마다 멸망하지 않고 영생을 얻게 하려 하심이라", ref: "요한복음 3:16", note: "너는 하나님께서 독생자를 주시기까지 사랑하신 가장 소중한 존재입니다." },
  { verse: "내가 산을 향하여 눈을 들리라 나의 도움이 어디서 올까 나의 도움은 천지를 지으신 여호와에게서로다", ref: "시편 121:1-2", note: "고개를 들어 천지를 지으신 하나님을 바라보는 하루가 되길 바랍니다." },
  { verse: "여호와께서 너를 실족하지 아니하게 하시며 너를 지키시는 이가 졸지 아니하시리로다", ref: "시편 121:3", note: "우리가 잠든 밤에도 하나님은 깨어 우리를 지켜보고 계십니다." },
  { verse: "청년이 무엇으로 그의 행실을 깨끗하게 하리이까 주의 말씀만 지킬 따름이니이다", ref: "시편 119:9", note: "세상의 유행이 아닌 하나님의 말씀을 기준으로 살아가는 멋진 청소년이 되자!" },
  { verse: "너는 청년의 때에 너의 창조주를 기억하라", ref: "전도서 12:1", note: "가장 빛나는 청소년의 시기에 하나님을 기억하는 것이 최고의 복입니다." },
  { verse: "태초에 하나님이 천지를 창조하시니라", ref: "창세기 1:1", note: "온 우주를 만드신 하나님이 바로 우리 아버지이십니다." },
  { verse: "하나님이 자기 형상 곧 하나님의 형상대로 사람을 창조하시되", ref: "창세기 1:27", note: "남들과 비교하지 마세요. 너는 하나님의 형상을 닮은 유일한 걸작품입니다." },
  { verse: "보라 내가 새 일을 행하리니 이제 나타낼 것이라 너희가 그것을 알지 못하겠느냐", ref: "이사야 43:19", note: "어제의 실패에 머물지 마세요. 하나님은 오늘도 새 일을 행하십니다." },
  { verse: "너는 두려워하지 말라 내가 너를 구속하였고 내가 너를 지명하여 불렀나니 너는 내 것이라", ref: "이사야 43:1", note: "하나님이 너의 이름을 직접 부르시며 '너는 내 것'이라 말씀하십니다." },
  { verse: "우리가 알거니와 하나님을 사랑하는 자 곧 그의 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라", ref: "로마서 8:28", note: "지금은 이해되지 않는 일들도 결국 선한 열매로 빚어주실 것입니다." },
  { verse: "너희는 이 세대를 본받지 말고 오직 마음을 새롭게 함으로 변화를 받아 하나님의 선하시고 기뻐하시고 온전하신 뜻이 무엇인지 분별하도록 하라", ref: "로마서 12:2", note: "남들이 다 가는 길이 아니라 하나님이 기뻐하시는 길을 선택해 보세요." },
  { verse: "소망 중에 즐거워하며 환난 중에 참으며 기도에 항상 힘쓰며", ref: "로마서 12:12", note: "어려운 순간에도 소망을 잃지 않고 기도하는 청소년부가 됩시다." },
  { verse: "사랑은 오래 참고 사랑은 온유하며 시기하지 아니하며 사랑은 자랑하지 아니하며 교만하지 아니하며", ref: "고린도전서 13:4", note: "오늘 만나는 친구와 가족에게 따뜻한 말 한마디로 사랑을 실천해 보세요." },
  { verse: "그런즉 믿음, 소망, 사랑, 이 세 가지는 항상 있을 것인데 그 중의 제일은 사랑이라", ref: "고린도전서 13:13", note: "우리의 모든 말과 행동 중심에 예수님의 사랑이 담기길 소망합니다." },
  { verse: "그런즉 누구든지 그리스도 안에 있으면 새로운 피조물이라 이전 것은 지나갔으니 보라 새 것이 되었도다", ref: "고린도후서 5:17", note: "예수님 안에서 우리는 날마다 새롭게 시작할 수 있습니다." },
  { verse: "우리가 선을 행하되 낙심하지 말지니 포기하지 아니하면 때가 이르매 거두리라", ref: "갈라디아서 6:9", note: "당장 결과가 보이지 않아도 포기하지 마세요. 하나님의 때에 반드시 거둡니다." },
  { verse: "오직 성령의 열매는 사랑과 희락과 화평과 오래 참음과 자비와 양선과 충성과 온유와 절제니", ref: "갈라디아서 5:22-23", note: "우리의 삶 속에 성령의 아름다운 열매가 주렁주렁 맺히길 기도합니다." },
  { verse: "너희는 그 은혜에 의하여 믿음으로 말미암아 구원을 받았으니 이것은 너희에게서 난 것이 아니요 하나님의 선물이라", ref: "에베소서 2:8", note: "우리가 받은 구원은 조건 없이 주신 하나님의 가장 큰 선물입니다." },
  { verse: "우리는 그가 만드신 바라 그리스도 예수 안에서 선한 일을 위하여 지으심을 받은 자니", ref: "에베소서 2:10", note: "하나님이 너를 이 땅에 보내신 특별한 목적과 사명이 있습니다." },
  { verse: "모든 겸손과 온유로 하고 오래 참음으로 사랑 가운데서 서로 용납하고", ref: "에베소서 4:2", note: "서로 다른 친구들의 모습을 이해하고 품어주는 넓은 마음을 구해요." },
  { verse: "평안의 매는 줄로 성령이 하나 되게 하신 것을 힘써 지키라", ref: "에베소서 4:3", note: "온양 청소년부가 성령 안에서 하나 되어 서로를 세워주길 축복합니다." },
  { verse: "너희 안에 이 마음을 품으라 곧 그리스도 예수의 마음이니", ref: "빌립보서 2:5", note: "오늘 하루 예수님이라면 어떻게 말씀하시고 행동하실지 생각해 보세요." },
  { verse: "너희 안에서 착한 일을 시작하신 이가 그리스도 예수의 날까지 이루실 줄을 우리는 확신하노라", ref: "빌립보서 1:6", note: "하나님은 우리를 시작만 하시는 분이 아니라 끝까지 완성하시는 분입니다." },
  { verse: "무슨 일을 하든지 마음을 다하여 주께 하듯 하고 사람에게 하듯 하지 말라", ref: "골로새서 3:23", note: "학교 공부도, 집안일도 주님께 드리듯 정성을 다해 해봅시다." },
  { verse: "하나님이 우리에게 주신 것은 두려워하는 마음이 아니요 오직 능력과 사랑과 절제하는 마음이니", ref: "디모데후서 1:7", note: "두려움이 찾아올 때마다 하나님이 주신 담대한 마음을 선포하세요." },
  { verse: "모든 성경은 하나님의 감동으로 된 것으로 교훈과 책망과 바르게 함과 의로 교육하기에 유익하니", ref: "디모데후서 3:16", note: "하루 한 구절이라도 하나님의 말씀을 가까이하는 습관을 만들어 보세요." },
  { verse: "믿음은 바라는 것들의 실상이요 보이지 않는 것들의 증거니", ref: "히브리서 11:1", note: "눈에 보이지 않아도 약속을 이루실 하나님을 믿음으로 바라봅시다." },
  { verse: "예수 그리스도는 어제나 오늘이나 영원토록 동일하시니라", ref: "히브리서 13:8", note: "변화무쌍한 세상 속에서도 변함없이 우리를 사랑하시는 주님을 의지하세요." },
  { verse: "너희 중에 누구든지 지혜가 부족하거든 모든 사람에게 후히 주시고 꾸짖지 아니하시는 하나님께 구하라 그리하면 주시리라", ref: "야고보서 1:5", note: "공부할 때도, 진로를 고민할 때도 하나님께 지혜를 구하면 후히 주십니다." },
  { verse: "하나님을 가까이 하라 그리하면 너희를 가까이 하시리라", ref: "야고보서 4:8", note: "오늘 주님께 한 걸음 더 가까이 다가가 보세요." },
  { verse: "사랑하는 자들아 우리가 서로 사랑하자 사랑은 하나님께 속한 것이니", ref: "요한일서 4:7", note: "먼저 다가가 인사하고 웃어주는 작은 사랑이 공동체를 살립니다." },
  { verse: "복 있는 사람은 악인들의 꾀를 따르지 아니하며 죄인들의 길에 서지 아니하며", ref: "시편 1:1", note: "어떤 길에 서 있는지가 우리의 내일을 결정합니다." },
  { verse: "여호와는 나의 빛이요 나의 구원이시니 내가 누구를 두려워하리요", ref: "시편 27:1", note: "어둠이 몰려와도 주님이 우리의 빛이 되어 주십니다." },
  { verse: "너희는 여호와의 선하심을 맛보아 알지어다 그에게 피하는 자는 복이 있도다", ref: "시편 34:8", note: "하나님의 선하심을 머리가 아닌 삶으로 경험해 보세요." },
  { verse: "네 길을 여호와께 맡기라 그를 의지하면 그가 이루시고", ref: "시편 37:5", note: "붙잡고 있던 길을 주님께 맡길 때 길이 열립니다." },
  { verse: "내 영혼아 네가 어찌하여 낙심하며 어찌하여 내 속에서 불안해 하는가 너는 하나님께 소망을 두라", ref: "시편 42:11", note: "낙심한 내 마음에게 소망을 선포하는 하루가 되자!" },
  { verse: "하나님은 우리의 피난처시요 힘이시니 환난 중에 만날 큰 도움이시라", ref: "시편 46:1", note: "힘들 때 도망갈 곳이 아니라 달려갈 피난처가 있습니다." },
  { verse: "하나님이여 내 속에 정한 마음을 창조하시고 내 안에 정직한 영을 새롭게 하소서", ref: "시편 51:10", note: "하나님은 무너진 마음을 새롭게 빚어 주시는 분입니다." },
  { verse: "네 짐을 여호와께 맡기라 그가 너를 붙드시고 의인의 요동함을 영원히 허락하지 아니하시리로다", ref: "시편 55:22", note: "혼자 지던 짐을 내려놓으면 주님이 우리를 붙드십니다." },
  { verse: "내 육체와 마음은 쇠약하나 하나님은 내 마음의 반석이시요 영원한 분깃이시라", ref: "시편 73:26", note: "몸과 마음이 지칠 때도 하나님은 변함없는 반석이십니다." },
  { verse: "여호와 하나님은 해요 방패이시라 여호와께서 은혜와 영화를 주시며", ref: "시편 84:11", note: "주님은 우리를 비추시는 해이자 지켜 주시는 방패이십니다." },
  { verse: "우리에게 우리 날 계수함을 가르치사 지혜로운 마음을 얻게 하소서", ref: "시편 90:12", note: "하루하루가 선물임을 알 때 지혜롭게 살 수 있습니다." },
  { verse: "여호와가 우리 하나님이신 줄 너희는 알지어다 그는 우리를 지으신 이요 우리는 그의 것이니", ref: "시편 100:3", note: "우리는 우연히 태어난 존재가 아니라 하나님의 것입니다." },
  { verse: "내 영혼아 여호와를 송축하며 그의 모든 은택을 잊지 말지어다", ref: "시편 103:2", note: "받은 은혜를 세어 보는 하루가 되길 바랍니다." },
  { verse: "이 날은 여호와께서 정하신 것이라 이 날에 우리가 즐거워하고 기뻐하리로다", ref: "시편 118:24", note: "오늘은 하나님이 정하신 날, 기뻐할 이유가 충분합니다." },
  { verse: "여호와께서 너의 출입을 지금부터 영원까지 지키시리로다", ref: "시편 121:8", note: "집에서 나설 때도 돌아올 때도 주님이 지키십니다." },
  { verse: "여호와께서 집을 세우지 아니하시면 세우는 자의 수고가 헛되며", ref: "시편 127:1", note: "열심히 하되, 세우시는 분은 하나님임을 기억해요." },
  { verse: "내가 주께 감사하옴은 나를 지으심이 심히 기묘하심이라", ref: "시편 139:14", note: "너는 하나님이 정성껏 지으신 기묘한 작품입니다." },
  { verse: "여호와를 경외하는 것이 지식의 근본이거늘", ref: "잠언 1:7", note: "모든 배움의 시작은 하나님을 경외하는 마음입니다." },
  { verse: "모든 지킬 만한 것 중에 더욱 네 마음을 지키라 생명의 근원이 이에서 남이니라", ref: "잠언 4:23", note: "마음을 지키는 것이 삶을 지키는 길입니다." },
  { verse: "유순한 대답은 분노를 쉬게 하여도 과격한 말은 노를 일으키느니라", ref: "잠언 15:1", note: "부드러운 말 한마디가 다툼을 멈추게 합니다." },
  { verse: "친구는 사랑이 끊어지지 아니하고 형제는 위급한 때를 위하여 났느니라", ref: "잠언 17:17", note: "힘들 때 곁에 있어 주는 친구가 진짜 친구입니다." },
  { verse: "여호와의 이름은 견고한 망대라 의인은 그리로 달려가서 안전함을 얻느니라", ref: "잠언 18:10", note: "불안할 때 달려갈 견고한 망대가 우리에게 있습니다." },
  { verse: "주께서 심지가 견고한 자를 평강하고 평강하도록 지키시리니", ref: "이사야 26:3", note: "마음을 주님께 고정할 때 평강이 찾아옵니다." },
  { verse: "나 여호와 너의 하나님이 네 오른손을 붙들고 네게 이르기를 두려워하지 말라 내가 너를 도우리라", ref: "이사야 41:13", note: "하나님이 직접 네 오른손을 붙들고 계십니다." },
  { verse: "너희를 향한 나의 생각을 내가 아나니 평안이요 재앙이 아니니라 너희에게 미래와 희망을 주는 것이니라", ref: "예레미야 29:11", note: "하나님의 계획은 우리에게 미래와 희망을 주는 것입니다." },
  { verse: "너는 내게 부르짖으라 내가 네게 응답하겠고 네가 알지 못하는 크고 은밀한 일을 네게 보이리라", ref: "예레미야 33:3", note: "부르짖어 기도할 때 하나님이 응답하십니다." },
  { verse: "여호와의 인자와 긍휼이 무궁하시므로 우리가 진멸되지 아니함이니이다 이것들이 아침마다 새로우니", ref: "애가 3:22-23", note: "하나님의 긍휼은 아침마다 새롭게 우리를 찾아옵니다." },
  { verse: "너의 하나님 여호와가 너의 가운데에 계시니 그는 구원을 베푸실 전능자이시라", ref: "스바냐 3:17", note: "전능하신 하나님이 지금 우리 가운데 계십니다." },
  { verse: "나는 여호와로 말미암아 즐거워하며 나의 구원의 하나님으로 말미암아 기뻐하리로다", ref: "하박국 3:18", note: "환경이 아니라 하나님 때문에 기뻐하는 믿음을 배워요." },
  { verse: "심령이 가난한 자는 복이 있나니 천국이 그들의 것임이요", ref: "마태복음 5:3", note: "비어 있는 마음에 천국이 임합니다." },
  { verse: "화평하게 하는 자는 복이 있나니 그들이 하나님의 아들이라 일컬음을 받을 것임이요", ref: "마태복음 5:9", note: "다툼 사이에서 화평을 만드는 사람이 하나님의 자녀입니다." },
  { verse: "너희는 먼저 그의 나라와 그의 의를 구하라 그리하면 이 모든 것을 너희에게 더하시리라", ref: "마태복음 6:33", note: "우선순위를 바로 세울 때 나머지는 하나님이 채우십니다." },
  { verse: "구하라 그리하면 너희에게 주실 것이요 찾으라 그리하면 찾아낼 것이요", ref: "마태복음 7:7", note: "기도는 구하고 찾고 두드리는 것입니다." },
  { verse: "네 마음을 다하고 목숨을 다하고 뜻을 다하여 주 너의 하나님을 사랑하라", ref: "마태복음 22:37", note: "가장 큰 계명은 하나님을 온전히 사랑하는 것입니다." },
  { verse: "사람으로는 할 수 없으되 하나님으로는 그렇지 아니하니 하나님으로는 다 하실 수 있느니라", ref: "마가복음 10:27", note: "내 힘으로 안 되는 일도 하나님으로는 가능합니다." },
  { verse: "대저 하나님의 모든 말씀은 능하지 못하심이 없느니라", ref: "누가복음 1:37", note: "하나님의 약속은 반드시 이루어집니다." },
  { verse: "태초에 말씀이 계시니라 이 말씀이 하나님과 함께 계셨으니 이 말씀은 곧 하나님이시니라", ref: "요한복음 1:1", note: "예수님은 태초부터 계신 말씀이십니다." },
  { verse: "나는 세상의 빛이니 나를 따르는 자는 어둠에 다니지 아니하고 생명의 빛을 얻으리라", ref: "요한복음 8:12", note: "예수님을 따르면 어둠 속을 헤매지 않습니다." },
  { verse: "내가 온 것은 양으로 생명을 얻게 하고 더 풍성히 얻게 하려는 것이라", ref: "요한복음 10:10", note: "예수님은 우리에게 풍성한 생명을 주러 오셨습니다." },
  { verse: "새 계명을 너희에게 주노니 서로 사랑하라 내가 너희를 사랑한 것 같이 너희도 서로 사랑하라", ref: "요한복음 13:34", note: "예수님의 사랑이 우리의 사랑의 기준입니다." },
  { verse: "내가 곧 길이요 진리요 생명이니 나로 말미암지 않고는 아버지께로 올 자가 없느니라", ref: "요한복음 14:6", note: "예수님이 하나님께 가는 유일한 길이십니다." },
  { verse: "나는 포도나무요 너희는 가지라 그가 내 안에, 내가 그 안에 거하면 사람이 열매를 많이 맺나니", ref: "요한복음 15:5", note: "예수님께 붙어 있을 때 열매가 맺힙니다." },
  { verse: "너희가 세상에서는 환난을 당하나 담대하라 내가 세상을 이기었노라", ref: "요한복음 16:33", note: "이미 이기신 주님이 우리와 함께 계십니다." },
  { verse: "오직 성령이 너희에게 임하시면 너희가 권능을 받고 내 증인이 되리라", ref: "사도행전 1:8", note: "성령의 능력이 우리를 증인으로 세우십니다." },
  { verse: "우리가 아직 죄인 되었을 때에 그리스도께서 우리를 위하여 죽으심으로 하나님께서 우리에 대한 자기의 사랑을 확증하셨느니라", ref: "로마서 5:8", note: "우리가 죄인일 때 이미 사랑이 확증되었습니다." },
  { verse: "하나님이 우리를 위하시면 누가 우리를 대적하리요", ref: "로마서 8:31", note: "하나님이 우리 편이시면 두려울 것이 없습니다." },
  { verse: "소망의 하나님이 모든 기쁨과 평강을 믿음 안에서 너희에게 충만하게 하사", ref: "로마서 15:13", note: "소망의 하나님이 기쁨과 평강으로 채우십니다." },
  { verse: "하나님은 미쁘사 너희가 감당하지 못할 시험 당함을 허락하지 아니하시고", ref: "고린도전서 10:13", note: "감당할 수 있는 시험만 허락하시는 신실한 하나님이십니다." },
  { verse: "내 은혜가 네게 족하도다 이는 내 능력이 약한 데서 온전하여짐이라", ref: "고린도후서 12:9", note: "약할 때 오히려 하나님의 능력이 온전해집니다." },
  { verse: "나의 하나님이 그리스도 예수 안에서 영광 가운데 그 풍성한 대로 너희 모든 쓸 것을 채우시리라", ref: "빌립보서 4:19", note: "필요한 모든 것을 하나님이 풍성히 채우십니다." },
];

// 절기 말씀: 성탄(12/20-26) · 사순절(재의수요일부터 성토요일까지) · 부활절(부활주일부터 7일)
const SEASONAL_VERSES = {
  christmas: [
    { verse: "한 아기가 우리에게 났고 한 아들을 우리에게 주신 바 되었는데", ref: "이사야 9:6", note: "성탄은 하나님이 우리에게 아들을 주신 날입니다." },
    { verse: "보라 처녀가 잉태하여 아들을 낳을 것이요 그의 이름은 임마누엘이라 하리라", ref: "마태복음 1:23", note: "임마누엘, 하나님이 우리와 함께 계십니다." },
    { verse: "베들레헴 에브라다야 너는 유다 족속 중에 작을지라도 이스라엘을 다스릴 자가 네게서 내게로 나올 것이라", ref: "미가 5:2", note: "작은 베들레헴에서 다스리실 분이 오셨습니다." },
    { verse: "첫아들을 낳아 강보로 싸서 구유에 뉘었으니 이는 여관에 있을 곳이 없음이러라", ref: "누가복음 2:7", note: "가장 낮은 구유에 오신 예수님을 기억합니다." },
    { verse: "무서워하지 말라 보라 내가 온 백성에게 미칠 큰 기쁨의 좋은 소식을 너희에게 전하노라 오늘 다윗의 동네에 너희를 위하여 구주가 나셨으니", ref: "누가복음 2:10-11", note: "성탄은 온 백성에게 미칠 큰 기쁨의 좋은 소식입니다." },
    { verse: "지극히 높은 곳에서는 하나님께 영광이요 땅에서는 하나님이 기뻐하신 사람들 중에 평화로다", ref: "누가복음 2:14", note: "성탄의 평화와 영광이 우리 가운데 임하길 축복합니다." },
    { verse: "말씀이 육신이 되어 우리 가운데 거하시매 우리가 그의 영광을 보니", ref: "요한복음 1:14", note: "말씀이 육신이 되어 우리 가운데 오셨습니다." }
  ],
  lent: [
    { verse: "너희는 옷을 찢지 말고 마음을 찢고 너희 하나님 여호와께로 돌아올지어다", ref: "요엘 2:13", note: "사순절은 마음을 찢고 하나님께 돌아가는 시간입니다." },
    { verse: "하나님께서 구하시는 제사는 상한 심령이라 하나님이여 상하고 통회하는 마음을 주께서 멸시하지 아니하시리이다", ref: "시편 51:17", note: "상한 마음을 하나님은 멸시하지 않으십니다." },
    { verse: "그가 찔림은 우리의 허물 때문이요 그가 상함은 우리의 죄악 때문이라", ref: "이사야 53:5", note: "예수님의 상하심으로 우리가 나음을 받았습니다." },
    { verse: "누구든지 나를 따라오려거든 자기를 부인하고 자기 십자가를 지고 나를 따를 것이니라", ref: "마태복음 16:24", note: "십자가를 지고 따르는 길이 제자의 길입니다." },
    { verse: "한 알의 밀이 땅에 떨어져 죽지 아니하면 한 알 그대로 있고 죽으면 많은 열매를 맺느니라", ref: "요한복음 12:24", note: "죽음을 통해 많은 열매를 맺으신 예수님을 묵상합니다." },
    { verse: "자기를 낮추시고 죽기까지 복종하셨으니 곧 십자가에 죽으심이라", ref: "빌립보서 2:8", note: "죽기까지 복종하신 예수님의 겸손을 배웁니다." },
    { verse: "우리에게 있는 대제사장은 우리의 연약함을 동정하지 못하실 이가 아니요", ref: "히브리서 4:15", note: "우리의 연약함을 아시는 주님이 계십니다." },
    { verse: "친히 나무에 달려 그 몸으로 우리 죄를 담당하셨으니", ref: "베드로전서 2:24", note: "십자가에서 우리 죄를 담당하신 사랑을 기억합니다." }
  ],
  easter: [
    { verse: "그가 여기 계시지 않고 그가 말씀하시던 대로 살아나셨느니라", ref: "마태복음 28:6", note: "부활의 아침, 빈 무덤이 우리에게 말합니다." },
    { verse: "놀라지 말라 너희가 십자가에 못 박히신 나사렛 예수를 찾는구나 그가 살아나셨고 여기 계시지 아니하니라", ref: "마가복음 16:6", note: "놀라지 마세요. 예수님은 살아나셨습니다." },
    { verse: "여기 계시지 않고 살아나셨느니라", ref: "누가복음 24:6", note: "죽음은 예수님을 붙잡아 둘 수 없었습니다." },
    { verse: "나는 부활이요 생명이니 나를 믿는 자는 죽어도 살겠고", ref: "요한복음 11:25", note: "부활이요 생명이신 예수님을 믿습니다." },
    { verse: "보지 못하고 믿는 자들은 복되도다", ref: "요한복음 20:29", note: "보지 못하고 믿는 우리에게 주신 복입니다." },
    { verse: "그리스도께서 죽은 자 가운데서 다시 살아나사 잠자는 자들의 첫 열매가 되셨도다", ref: "고린도전서 15:20", note: "예수님은 부활의 첫 열매가 되셨습니다." },
    { verse: "그리스도께서 죽은 자 가운데서 살아나셨으매 다시 죽지 아니하시고", ref: "로마서 6:9", note: "다시 죽지 않으시는 주님이 우리와 함께 계십니다." }
  ]
};

// 부활주일 계산 (서방 교회력)
const getEasterSunday = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
};

// 날짜 기준 자동 절기 (한국기독교장로회 삼위일체력 기준, 앱 절기 6종에 맞춤)
const getAutoSeasonKey = (now = new Date()) => {
  const y = now.getFullYear();
  const today = new Date(y, now.getMonth(), now.getDate());
  const easter = getEasterSunday(y);
  const ashWednesday = new Date(easter.getTime() - 46 * 86400000);
  const pentecost = new Date(easter.getTime() + 49 * 86400000);
  const christmas = new Date(y, 11, 25);
  const adventStart = new Date(christmas.getTime() - (((christmas.getDay() + 6) % 7) + 22) * 86400000);
  const sep1 = new Date(y, 8, 1);
  const creationStart = new Date(y, 8, 1 + ((7 - sep1.getDay()) % 7));
  if (today >= christmas || today < new Date(y, 0, 6)) return 'christmas';
  if (today >= adventStart) return 'advent';
  if (today >= creationStart) return 'creation';
  if (today >= pentecost) return 'creation';
  if (today >= easter) return 'pentecost';
  if (today >= ashWednesday) return 'lent';
  return 'epiphany';
};

// 절기 배지 문구: "성탄절 첫째주일"처럼 절기 시작 후 몇째 주일인지 표시
const getSeasonWeekLabel = (seasonKey, now = new Date()) => {
  const name = SEASONS[seasonKey]?.name || '';
  const y = now.getFullYear();
  const today = new Date(y, now.getMonth(), now.getDate());
  const easter = getEasterSunday(y);
  const christmas = new Date(y, 11, 25);
  const sep1 = new Date(y, 8, 1);
  const starts = {
    advent: new Date(christmas.getTime() - (((christmas.getDay() + 6) % 7) + 22) * 86400000),
    christmas: today.getMonth() === 0 ? new Date(y - 1, 11, 25) : christmas,
    epiphany: new Date(y, 0, 6),
    lent: new Date(easter.getTime() - 46 * 86400000),
    pentecost: easter,
    creation: new Date(y, 8, 1 + ((7 - sep1.getDay()) % 7)),
  };
  const start = starts[seasonKey];
  if (!start) return name;
  // 절기 첫 주일 = 시작일 이후 첫 일요일 (시작일이 일요일이면 그날)
  const firstSunday = new Date(start.getTime() + ((7 - start.getDay()) % 7) * 86400000);
  if (today < firstSunday) return name;
  const week = Math.floor((today - firstSunday) / (7 * 86400000)) + 1;
  const ordinals = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째', '열한째', '열두째', '열셋째'];
  return `${name} ${ordinals[week - 1] || week + '째'}주일`;
};

const getSeasonalVerse = (now) => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayMs = 1000 * 60 * 60 * 24;
  // 성탄: 12월 20일~26일
  if (now.getMonth() === 11 && now.getDate() >= 20 && now.getDate() <= 26) {
    return SEASONAL_VERSES.christmas[(now.getDate() - 20) % SEASONAL_VERSES.christmas.length];
  }
  const easter = getEasterSunday(now.getFullYear());
  const diffFromEaster = Math.floor((today - easter) / dayMs);
  // 부활절: 부활주일부터 7일
  if (diffFromEaster >= 0 && diffFromEaster < 7) {
    return SEASONAL_VERSES.easter[diffFromEaster % SEASONAL_VERSES.easter.length];
  }
  // 사순절: 재의수요일(부활절 46일 전)부터 성토요일(부활절 전날)까지
  if (diffFromEaster >= -46 && diffFromEaster < 0) {
    return SEASONAL_VERSES.lent[(diffFromEaster + 46) % SEASONAL_VERSES.lent.length];
  }
  return null;
};

// ==========================================
// 5. 면류관 만들기(합체 퍼즐) 9단계 설정
// ==========================================
const MERGE_LEVELS = [
  { level: 0, name: '겨자씨', emoji: '🌱', radius: 17, color: '#dcfce7', border: '#16a34a', score: 10 },
  { level: 1, name: '새싹', emoji: '🌿', radius: 23, color: '#bbf7d0', border: '#059669', score: 25 },
  { level: 2, name: '물고기', emoji: '🐟', radius: 29, color: '#bae6fd', border: '#0284c7', score: 50 },
  { level: 3, name: '비둘기', emoji: '🕊️', radius: 36, color: '#e0e7ff', border: '#4f46e5', score: 90 },
  { level: 4, name: '성경책', emoji: '📖', radius: 44, color: '#fef3c7', border: '#d97706', score: 150 },
  { level: 5, name: '촛불', emoji: '🕯️', radius: 52, color: '#ffedd5', border: '#ea580c', score: 250 },
  { level: 6, name: '찬양기타', emoji: '🎸', radius: 61, color: '#ffe4e6', border: '#e11d48', score: 400 },
  { level: 7, name: '십자가', emoji: '✝️', radius: 71, color: '#ede9fe', border: '#7c3aed', score: 650 },
  { level: 8, name: '면류관', emoji: '👑', radius: 82, color: '#fef08a', border: '#ca8a04', score: 1000 }
];

const INITIAL_PUBLIC_DATA = {
  season: 'creation',
  notice: {
    active: true,
    isImportantPopup: false,
    title: '이번 주일 예배 및 소그룹 모임 안내',
    content: '이번 주일 예배는 오전 11시 청소년부실에서 드립니다.\n예배 후 학년별 소그룹 모임과 퀴즈 시상이 있으니 성경책과 필기도구를 지참해 주세요!'
  },
  typingData: {
    reference: '에베소서 2장 21절에서 22절',
    verses: [
      '그의 안에서 건물마다 서로 연결하여 주 안에서 성전이 되어 가고',
      '너희도 성령 안에서 하나님이 거하실 처소가 되기 위하여 그리스도 예수 안에서 함께 지어져 가느니라'
    ]
  },
  praises: [
    { id: 1, title: '함께 지어져 가네', artist: '청소년부 찬양팀', key: '이번 달 찬양', url: 'https://www.youtube.com/watch?v=TtH4qHWdTto&list=RDTtH4qHWdTto&start_radio=1' },
    { id: 2, title: '우리가 의지하는 주의 사랑', artist: '청소년부 찬양팀', key: '이번 달 찬양', url: 'https://www.youtube.com/watch?v=IEBTRN-txPU&list=RDIEBTRN-txPU&start_radio=1' },
    { id: 3, title: '영접송', artist: '청소년부 찬양팀', key: '이번 달 찬양', url: 'https://www.youtube.com/watch?v=W1uussHIX9o&list=RDW1uussHIX9o&start_radio=1' }
  ],
  calendar: [
    { week: '1주차', date: '11월 1일', title: '성찬 주일 & 말씀 묵상 나눔', desc: '예배 후 반별 소그룹 말씀 나눔 및 생일자 축하' },
    { week: '2주차', date: '11월 8일', title: '청소년부 찬양 집회', desc: '뜨거운 찬양과 기도로 하나 되는 주일' },
    { week: '3주차', date: '11월 15일', title: '추수감사절 연합예배', desc: '한 해 동안 지켜주신 은혜에 감사하는 특별 순서' },
    { week: '4주차', date: '11월 22일', title: '창조절 환경 캠페인 & 레크리에이션', desc: '하나님의 창조 세계를 돌보는 반별 미션 게임' },
    { week: '5주차', date: '11월 29일', title: '대림절 준비 기도회', desc: '성탄을 기다리며 이웃 사랑을 나누는 기도 시간' }
  ],
  worshipOrder: {
    weekKey: '',
    thisWeek: { date: '이번 주일', prayer: '안소윤 (고1)', scripture: '이주원 (중2)', passage: '에베소서 2:19-22' },
    nextWeek: { date: '다음 주일', prayer: '송하준 (고2)', scripture: '강사무엘 (중3)', passage: '창세기 1:26-31' }
  },
  photos: [
    {
      id: 1,
      title: '가을 야외 예배 및 바비큐 파티',
      date: '2026.10.18',
      url: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80',
      urls: ['https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80'],
      desc: '맑은 가을 하늘 아래 함께 웃고 뛰며 교제했던 행복한 시간이었습니다.'
    },
    {
      id: 2,
      title: '찬양팀 특별 연습 현장',
      date: '2026.11.07',
      url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
      urls: ['https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80'],
      desc: '주일 예배를 사모하며 기도로 준비하는 청소년부 찬양팀!'
    }
  ],
  quiz: {
    title: '지난 주일 설교 말씀 퀴즈',
    passage: '에베소서 2:22',
    questions: [
      {
        type: 'choice',
        q: '우리가 그리스도 예수 안에서 함께 지어져 가는 목적은 무엇인가요?',
        options: ['세상의 큰 건물', '하나님이 거하실 처소', '우리만의 동아리', '유명한 학교'],
        answer: 1
      },
      {
        type: 'choice',
        q: '함께 지어져 가는 과정에서 우리를 하나로 묶어주시는 분은 누구신가요?',
        options: ['우리의 노력', '성령님', '친구들의 인기', '시간의 흐름'],
        answer: 1
      }
    ],
    completers: []
  },
  prayerRequests: [],
  gameRanking: [],
  doveRanking: [],
  babelRanking: [],
  blockRanking: [],
  typingRanking: [],
  luckyEvent: {
    active: false,
    prizeName: '빙그레 바나나우유 ',
    maxWinners: 3,
    winChance: 20,
    winners: []
  },
  monthlyBirthdays: {
    month: 11,
    list: []
  }
};

const INITIAL_PRIVATE_DATA = {
  classes: {
    m1: { id: 'm1', grade: '중1', teacher: '담당 선생님', students: [] },
    m2: { id: 'm2', grade: '중2', teacher: '담당 선생님', students: [] },
    m3: { id: 'm3', grade: '중3', teacher: '담당 선생님', students: [] },
    h1: { id: 'h1', grade: '고1', teacher: '담당 선생님', students: [] },
    h2: { id: 'h2', grade: '고2', teacher: '담당 선생님', students: [] },
    h3: { id: 'h3', grade: '고3', teacher: '담당 선생님', students: [] }
  },
  attendanceRecords: {}
};

// ==========================================
// 6. 날짜 및 주간 기준 유틸리티 함수
// ==========================================
const getTodayStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const getFormattedDateDot = () => {
  const now = new Date();
  return `${now.getFullYear()}. ${String(now.getMonth() + 1).padStart(2, '0')}. ${String(now.getDate()).padStart(2, '0')}`;
};

const getNowTimeStr = () => {
  const now = new Date();
  return `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

// 고정 출석 상태: fixedStatus('second'|'long_absent')가 있으면 기록이 없는 주도 그 상태로 표시.
// 옛 장결 고정(isLongAbsent)도 같은 방식으로 취급한다.
const getFixedStatus = (stu) => stu?.fixedStatus || (stu?.isLongAbsent ? 'long_absent' : '');

const getLatestSundayStr = () => {
  const now = new Date();
  // 2027 학년 이동 직후에는 지난 주일(2026-12-27)과 혼동되지 않도록 첫 출석일을 2027-01-03으로 고정
  if (now < new Date(2027, 0, 3)) return '2027-01-03';
  const sun = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  return `${sun.getFullYear()}-${String(sun.getMonth() + 1).padStart(2, '0')}-${String(sun.getDate()).padStart(2, '0')}`;
};

const getMondayWeekKey = () => {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;
};

const extractCurrentMonthBirthdays = (classesObj) => {
  const currentMonth = new Date().getMonth() + 1;
  const list = [];

  CLASS_SEQUENTIAL_ORDER.forEach((cid) => {
    const cls = classesObj?.[cid];
    if (!cls || !Array.isArray(cls.students)) return;
    cls.students.forEach((stu) => {
      if (!stu.birth || stu.birth === '-') return;
      const parts = stu.birth.trim().split(/[.\/-]/);
      const bMonth = parseInt(parts[0], 10);
      const bDay = parseInt(parts[1], 10) || 99;
      if (bMonth === currentMonth) {
        list.push({
          grade: cls.grade,
          name: stu.name,
          birth: stu.birth.trim(),
          day: bDay
        });
      }
    });
  });

  list.sort((a, b) => a.day - b.day);
  return {
    month: currentMonth,
    list: list.map(({ grade, name, birth }) => ({ grade, name, birth }))
  };
};

const checkShortAnswer = (userRaw, expectedRaw) => {
  const normalize = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
  const userNorm = normalize(userRaw);
  if (!userNorm) return false;
  const acceptedList = String(expectedRaw || '')
    .split(',')
    .map((item) => normalize(item))
    .filter(Boolean);
  return acceptedList.includes(userNorm);
};

const getNoticeSignature = (noticeObj) =>
  `${(noticeObj?.title || '').trim()}||${(noticeObj?.content || '').trim()}`;

// ==========================================
// 7. 전체화면 감성 말씀카드
// ==========================================
function FullscreenVerseCard({ verseObj, onClose, onHideToday }) {
  const overlayRef = useRef(null);
  const rippleLayerRef = useRef(null);
  const isClosingRef = useRef(false);
  const animIdRef = useRef(null);

  const dayTheme = useMemo(() => {
    const idx = new Date().getDay();
    return VERSE_CARD_BACKGROUNDS[idx % VERSE_CARD_BACKGROUNDS.length];
  }, []);

  const formattedLines = useMemo(() => {
    return formatKoreanVerseLines(verseObj?.verse || '');
  }, [verseObj]);

  useEffect(() => {
    return () => {
      if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    };
  }, []);

  const handleCardTap = (e) => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    const overlayEl = overlayRef.current;
    const rippleEl = rippleLayerRef.current;
    if (!overlayEl) {
      onClose();
      return;
    }

    const rect = overlayEl.getBoundingClientRect();
    const clientX = e.touches && e.touches.length > 0 ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches && e.touches.length > 0 ? e.touches[0].clientY : e.clientY;
    const x = (typeof clientX === 'number' ? clientX : rect.left + rect.width / 2) - rect.left;
    const y = (typeof clientY === 'number' ? clientY : rect.top + rect.height / 2) - rect.top;

    if (rippleEl) {
      const glowRing = document.createElement('div');
      glowRing.style.cssText = `
        position: absolute;
        left: ${x}px;
        top: ${y}px;
        width: 420px;
        height: 420px;
        border-radius: 9999px;
        background: radial-gradient(circle, rgba(255,255,255,0) 42%, rgba(255,255,255,0.28) 54%, rgba(255,255,255,0) 68%);
        animation: softWaterRing 1.25s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      `;
      rippleEl.appendChild(glowRing);
    }

    const maxRadius = Math.hypot(
      Math.max(x, rect.width - x),
      Math.max(y, rect.height - y)
    ) + 150;

    const duration = 1350;
    const startTime = performance.now();

    const animateReveal = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const ease = -(Math.cos(Math.PI * t) - 1) / 2;

      const currentRadius = ease * maxRadius;
      const feather = 140;
      const innerStop = Math.max(0, currentRadius - feather);
      const outerStop = currentRadius + feather * 0.45;

      const maskGrad = `radial-gradient(circle at ${x}px ${y}px, rgba(0,0,0,0) ${innerStop}px, rgba(0,0,0,0.45) ${(innerStop + outerStop) / 2}px, rgba(0,0,0,1) ${outerStop}px)`;
      overlayEl.style.maskImage = maskGrad;
      overlayEl.style.webkitMaskImage = maskGrad;

      if (t < 1) {
        animIdRef.current = requestAnimationFrame(animateReveal);
      } else {
        onClose();
      }
    };

    animIdRef.current = requestAnimationFrame(animateReveal);
  };

  const handleHideClick = (e) => {
    e.stopPropagation();
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    if (overlayRef.current) {
      overlayRef.current.classList.add('verse-card-dissolving');
    }
    setTimeout(() => {
      onHideToday();
    }, 550);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-center pointer-events-none">
      <div className="w-full max-w-md h-full relative overflow-hidden pointer-events-auto">
        <div
          ref={overlayRef}
          onClick={handleCardTap}
          className="verse-card-layer absolute inset-0 cursor-pointer overflow-hidden flex flex-col justify-between p-6 text-white select-none"
        >
          <div
            className="absolute inset-0 -z-20"
            style={{ background: dayTheme.grad }}
          />
          <img
            src={dayTheme.img}
            alt=""
            className="absolute inset-0 w-full h-full object-cover -z-10"
          />
          <div
            className="absolute inset-0 -z-10"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(0,0,0,0.24) 0%, rgba(0,0,0,0.52) 68%, rgba(0,0,0,0.78) 100%)'
            }}
          />

          <div className="relative z-10 flex items-center justify-between text-[11px] text-white/75 tracking-wide pt-1">
            <span>{getFormattedDateDot()}</span>
            <span>온양장로교회 청소년부</span>
          </div>

          <div className="relative z-10 flex flex-col items-center text-center px-2 my-auto">
            <div className="font-verse text-[17px] leading-[1.95] tracking-[-0.01em] text-white/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.4)] space-y-0.5">
              {formattedLines.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>

            <div className="w-6 h-[1px] bg-white/40 my-4" />

            <p className="font-verse text-[13px] text-white/85 tracking-wider">
              — {verseObj?.ref}
            </p>

            {verseObj?.note && (
              <div className="mt-6 w-full max-w-[300px] px-4 py-3.5 rounded-2xl bg-black/25 backdrop-blur-md border border-white/15 shadow-lg">
                <p className="text-[12.5px] leading-[1.65] text-white/90 font-normal break-keep">
                  {verseObj.note}
                </p>
              </div>
            )}
          </div>

          <div className="relative z-10 flex justify-center pb-2">
            <button
              type="button"
              onClick={handleHideClick}
              className="px-4 py-1.5 rounded-full text-[11px] text-white/80 hover:text-white bg-black/25 hover:bg-black/45 border border-white/20 backdrop-blur-xs transition"
            >
              오늘 하루 보지 않기
            </button>
          </div>
        </div>

        <div ref={rippleLayerRef} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" />
      </div>
    </div>
  );
}

// ==========================================
// 8. 절기별 낙하 이펙트 오버레이
// ==========================================
function SeasonEffectOverlay({ type }) {
  const particles = useMemo(() => {
    return Array.from({ length: 16 }, (_, i) => ({
      id: i,
      left: `${(i * 43) % 96}%`,
      size: `${14 + (i % 3) * 3}px`,
      dotSize: `${6 + (i % 3) * 2}px`,
      duration: `${7 + (i % 4) * 1.5}s`,
      delay: `${(i % 6) * 0.9}s`,
      opacity: 0.72,
      char: type === 'dove' ? '🕊️' : '❄️'
    }));
  }, [type]);

  if (!type) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {particles.map((p) =>
        type === 'snow' ? (
          <span
            key={p.id}
            style={{
              left: p.left,
              width: p.dotSize,
              height: p.dotSize,
              opacity: p.opacity,
              animationDuration: p.duration,
              animationDelay: p.delay
            }}
            className="season-particle absolute -top-6 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)]"
          />
        ) : (
          <span
            key={p.id}
            style={{
              left: p.left,
              fontSize: p.size,
              opacity: p.opacity,
              animationDuration: p.duration,
              animationDelay: p.delay
            }}
            className="season-particle absolute -top-8 select-none"
          >
            {p.char}
          </span>
        )
      )}
    </div>
  );
}

// ==========================================
// 내 기록: 이름과 게임별 최고 기록을 이 폰에 저장 (로그인 없음)
// ==========================================
const getMyName = () => {
  try { return localStorage.getItem('onyang_my_name') || ''; } catch (_) { return ''; }
};
const saveMyName = (name) => {
  try { localStorage.setItem('onyang_my_name', name); } catch (_) {}
};
const getMyBest = (gameKey) => {
  try {
    const all = JSON.parse(localStorage.getItem('onyang_my_best') || '{}');
    return all[gameKey] || 0;
  } catch (_) { return 0; }
};
const saveMyBest = (gameKey, score) => {
  try {
    const all = JSON.parse(localStorage.getItem('onyang_my_best') || '{}');
    if (score > (all[gameKey] || 0)) {
      all[gameKey] = score;
      localStorage.setItem('onyang_my_best', JSON.stringify(all));
    }
  } catch (_) {}
};

// 주간 퀴즈 연속 완료 (이 폰 기준, 퀴즈 제목이 바뀌면 새 주차로 본다)
const getQuizStreak = () => {
  try {
    return JSON.parse(localStorage.getItem('onyang_quiz_streak') || '{"streak":0}').streak || 0;
  } catch (_) { return 0; }
};
const recordQuizStreak = (quizTitle) => {
  try {
    const prev = JSON.parse(localStorage.getItem('onyang_quiz_streak') || '{}');
    if (prev.title === quizTitle) return prev.streak || 1;
    const now = new Date();
    const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    const weekKey = sunday.toISOString().slice(0, 10);
    const lastSunday = new Date(sunday.getTime() - 7 * 24 * 60 * 60 * 1000);
    const lastWeekKey = lastSunday.toISOString().slice(0, 10);
    const streak = prev.week === lastWeekKey ? (prev.streak || 0) + 1 : 1;
    localStorage.setItem('onyang_quiz_streak', JSON.stringify({ title: quizTitle, week: weekKey, streak }));
    return streak;
  } catch (_) { return 1; }
};

function RankingRows({ rankings, scoreClass, unit, showSeconds }) {
  const [expanded, setExpanded] = useState(false);
  const visible = rankings.slice(0, expanded ? 10 : 5);
  return (
    <>
      {visible.map((r, idx) => (
        <div key={idx} className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-slate-50">
          <div className="flex items-center gap-2">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
              idx === 0 ? 'bg-amber-400 text-white' : idx === 1 ? 'bg-slate-400 text-white' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-slate-200 text-slate-600'
            }`}>
              {idx + 1}
            </span>
            <span className="font-bold text-slate-800">{r.name}</span>
          </div>
          <span className={`font-bold ${scoreClass}`}>
            {r.score.toLocaleString()}{unit}
            {showSeconds && typeof r.seconds === 'number' && (
              <span className="text-[10px] font-semibold text-slate-500 ml-1">({r.seconds.toFixed(1)}초)</span>
            )}
          </span>
        </div>
      ))}
      {rankings.length > 5 && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="w-full py-1.5 text-[11px] font-bold text-slate-500 hover:text-slate-700"
        >
          {expanded ? '접기' : '더보기'}
        </button>
      )}
    </>
  );
}

function MyRecordLine({ rankings, gameKey, unit }) {
  const myName = getMyName();
  const myBest = getMyBest(gameKey);
  if (!myName && !myBest) return null;
  const myRankIdx = myName ? rankings.findIndex((r) => r.name === myName) : -1;
  const displayBest = Math.max(myBest, myRankIdx >= 0 ? rankings[myRankIdx].score : 0);
  if (!displayBest) return null;
  return (
    <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-amber-50 border border-amber-200">
      <span className="font-bold text-amber-800">내 최고 기록{myName ? ` (${myName})` : ''}</span>
      <span className="font-bold text-amber-700">
        {displayBest.toLocaleString()}{unit}
        {myRankIdx >= 0 ? ` · 현재 ${myRankIdx + 1}위` : ' · TOP 10 밖'}
      </span>
    </div>
  );
}

// ==========================================
// 9-A. 게임 1: 👑 면류관 만들기
// ==========================================
function MergePuzzleGame({ rankings, onSaveScore }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [nextLevel, setNextLevel] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [playerName, setPlayerName] = useState(() => getMyName());
  const [scoreSaved, setScoreSaved] = useState(false);

  const dropXRef = useRef(160);

  const gameState = useRef({
    balls: [],
    score: 0,
    nextLevel: 0,
    canDrop: true,
    gameOver: false,
    idCounter: 1
  });

  const WIDTH = 320;
  const HEIGHT = 400;
  const DANGER_Y = 82;

  // 떨어지는 조각은 작은 단계가 더 자주 나온다 (겨자씨 40% · 새싹 30% · 물고기 20% · 비둘기 10%)
  const pickDropLevel = () => {
    const roll = Math.random();
    if (roll < 0.4) return 0;
    if (roll < 0.7) return 1;
    if (roll < 0.9) return 2;
    return 3;
  };

  const resetGame = () => {
    const startLv = pickDropLevel();
    gameState.current = {
      balls: [],
      score: 0,
      nextLevel: startLv,
      canDrop: true,
      gameOver: false,
      idCounter: 1
    };
    dropXRef.current = 160;
    setScore(0);
    setNextLevel(startLv);
    setGameOver(false);
    setScoreSaved(false);
  };

  const triggerManualFinish = () => {
    if (score <= 0) {
      alert("점수를 획득한 뒤 기록을 남길 수 있습니다!");
      return;
    }
    gameState.current.gameOver = true;
    setGameOver(true);
  };

  useEffect(() => {
    resetGame();
    let animId;

    const drawBall = (ctx, x, y, spec) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, spec.radius, 0, Math.PI * 2);
      ctx.fillStyle = spec.color;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = spec.border;
      ctx.stroke();

      ctx.font = `${Math.round(spec.radius * 1.05)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.emoji, x, y + 1);
      ctx.restore();
    };

    let lastTimestamp = null;
    const updatePhysics = (timestamp) => {
      // 화면 주사율(60Hz/120Hz)과 상관없이 같은 속도로 움직이게 시간 보정
      const dt =
        lastTimestamp === null
          ? 1
          : Math.max(0.25, Math.min(2, (timestamp - lastTimestamp) / 16.667));
      lastTimestamp = timestamp;
      const state = gameState.current;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      if (!state.gameOver) {
        const gravity = 0.45;
        const damping = 0.32;
        const friction = 0.94;

        for (let b of state.balls) {
          b.age = (b.age || 0) + dt;
          b.vy += gravity * dt;
          b.vx *= Math.pow(friction, dt);
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          if (b.x - b.r < 0) { b.x = b.r; b.vx = -b.vx * damping; }
          if (b.x + b.r > WIDTH) { b.x = WIDTH - b.r; b.vx = -b.vx * damping; }
          if (b.y + b.r >= HEIGHT) {
            b.y = HEIGHT - b.r;
            b.vy = -b.vy * damping;
            if (Math.abs(b.vy) < 0.8) b.vy = 0;
          }
        }

        let mergedIds = new Set();
        let newBalls = [];

        for (let iter = 0; iter < 4; iter++) {
          for (let i = 0; i < state.balls.length; i++) {
            for (let j = i + 1; j < state.balls.length; j++) {
              const b1 = state.balls[i];
              const b2 = state.balls[j];
              if (mergedIds.has(b1.id) || mergedIds.has(b2.id)) continue;

              const dx = b2.x - b1.x;
              const dy = b2.y - b1.y;
              const dist = Math.hypot(dx, dy);
              const minDist = b1.r + b2.r;

              if (dist < minDist) {
                if (iter === 0 && b1.level === b2.level) {
                  mergedIds.add(b1.id);
                  mergedIds.add(b2.id);

                  if (b1.level < MERGE_LEVELS.length - 1) {
                    const nextLv = b1.level + 1;
                    const spec = MERGE_LEVELS[nextLv];
                    newBalls.push({
                      id: state.idCounter++,
                      level: nextLv,
                      x: Math.max(spec.radius, Math.min(WIDTH - spec.radius, (b1.x + b2.x) / 2)),
                      y: Math.min(HEIGHT - spec.radius, (b1.y + b2.y) / 2),
                      vx: 0,
                      vy: -1.0,
                      r: spec.radius,
                      age: 0,
                      dangerFrames: 0
                    });
                    state.score += spec.score;
                    setScore(state.score);
                  } else {
                    state.score += 2000;
                    setScore(state.score);
                  }
                } else if (dist > 0.001) {
                  const overlap = (minDist - dist) * 0.5;
                  const nx = dx / dist;
                  const ny = dy / dist;
                  b1.x -= nx * overlap;
                  b1.y -= ny * overlap;
                  b2.x += nx * overlap;
                  b2.y += ny * overlap;

                  if (b1.y + b1.r > HEIGHT) b1.y = HEIGHT - b1.r;
                  if (b2.y + b2.r > HEIGHT) b2.y = HEIGHT - b2.r;
                  if (b1.x - b1.r < 0) b1.x = b1.r;
                  if (b1.x + b1.r > WIDTH) b1.x = WIDTH - b1.r;
                  if (b2.x - b2.r < 0) b2.x = b2.r;
                  if (b2.x + b2.r > WIDTH) b2.x = WIDTH - b2.r;

                  const rvx = b2.vx - b1.vx;
                  const rvy = b2.vy - b1.vy;
                  const velAlongNormal = rvx * nx + rvy * ny;
                  if (velAlongNormal < 0) {
                    const impulse = -(1 + damping) * velAlongNormal * 0.5;
                    b1.vx -= impulse * nx;
                    b1.vy -= impulse * ny;
                    b2.vx += impulse * nx;
                    b2.vy += impulse * ny;
                  }
                }
              }
            }
          }
        }

        if (mergedIds.size > 0) {
          state.balls = state.balls.filter((b) => !mergedIds.has(b.id)).concat(newBalls);
        }

        for (let b of state.balls) {
          if (b.age > 90 && b.y - b.r <= DANGER_Y) {
            b.dangerFrames = (b.dangerFrames || 0) + dt;
            if (b.dangerFrames >= 120) {
              state.gameOver = true;
              setGameOver(true);
              break;
            }
          } else {
            b.dangerFrames = Math.max(0, (b.dangerFrames || 0) - 0.5 * dt);
          }
        }
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      ctx.save();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(0, DANGER_Y);
      ctx.lineTo(WIDTH, DANGER_Y);
      ctx.stroke();

      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('위험선 (닿으면 종료)', WIDTH - 8, DANGER_Y - 5);
      ctx.restore();

      if (!state.gameOver && state.canDrop) {
        const curSpec = MERGE_LEVELS[state.nextLevel];
        const currentX = dropXRef.current;

        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(currentX, 34);
        ctx.lineTo(currentX, HEIGHT);
        ctx.stroke();
        ctx.restore();

        drawBall(ctx, currentX, 34, curSpec);
      }

      for (let b of state.balls) {
        drawBall(ctx, b.x, b.y, MERGE_LEVELS[b.level]);
      }

      animId = requestAnimationFrame(updatePhysics);
    };

    animId = requestAnimationFrame(updatePhysics);
    return () => cancelAnimationFrame(animId);
  }, []);

  const updatePointerX = (e) => {
    if (gameState.current.gameOver || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches && e.touches.length > 0 ? e.touches[0].clientX : e.clientX;
    if (typeof clientX !== 'number') return;
    const relX = ((clientX - rect.left) / rect.width) * WIDTH;
    const r = MERGE_LEVELS[gameState.current.nextLevel].radius;
    dropXRef.current = Math.max(r + 4, Math.min(WIDTH - r - 4, relX));
  };

  const handleDrop = (e) => {
    if (e.type === 'touchend') e.preventDefault();
    updatePointerX(e);
    const state = gameState.current;
    if (state.gameOver || !state.canDrop) return;

    const spec = MERGE_LEVELS[state.nextLevel];
    const safeX = Math.max(spec.radius + 4, Math.min(WIDTH - spec.radius - 4, dropXRef.current));

    state.balls.push({
      id: state.idCounter++,
      level: state.nextLevel,
      x: safeX,
      y: 34,
      vx: (Math.random() - 0.5) * 0.35,
      vy: 1.8,
      r: spec.radius,
      age: 0,
      dangerFrames: 0
    });

    state.canDrop = false;
    const upcoming = pickDropLevel();
    state.nextLevel = upcoming;
    setNextLevel(upcoming);

    setTimeout(() => {
      state.canDrop = true;
    }, 340);
  };

  const handleRecordSubmit = (e) => {
    e.preventDefault();
    if (!playerName.trim() || score <= 0) return;
    saveMyName(playerName.trim());
    saveMyBest('crown', score);
    onSaveScore(playerName.trim(), score);
    setScoreSaved(true);
  };

  return (
    <div className="space-y-3">
      <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-md">
        <div>
          <div className="text-[10px] text-amber-300 font-bold">면류관 만들기 점수</div>
          <div className="text-xl font-bold">{score.toLocaleString()}점</div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white/10 px-2.5 py-1.5 rounded-xl">
            <span className="text-[10px] text-slate-300">지금:</span>
            <span className="text-base">{MERGE_LEVELS[nextLevel].emoji}</span>
          </div>
          {!gameOver && score > 0 && (
            <button
              onClick={triggerManualFinish}
              className="text-[11px] font-bold text-amber-900 bg-amber-300 px-2.5 py-1.5 rounded-xl"
            >
              기록 등록
            </button>
          )}
          <button
            onClick={resetGame}
            className="p-2 rounded-xl bg-white/15 text-white hover:bg-white/25"
            title="다시 시작"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="bg-white/85 backdrop-blur-md px-2.5 py-2 rounded-xl border border-white flex items-center justify-between text-[10px] overflow-x-auto gap-1">
        {MERGE_LEVELS.map((lv, i) => (
          <React.Fragment key={lv.level}>
            <span className="flex flex-col items-center shrink-0">
              <span className="text-sm">{lv.emoji}</span>
              <span className="text-[9px] text-slate-500 font-medium">{lv.name}</span>
            </span>
            {i < MERGE_LEVELS.length - 1 && <span className="text-slate-300">›</span>}
          </React.Fragment>
        ))}
      </div>

      <div className="relative bg-white/95 rounded-3xl border-2 border-slate-200 shadow-inner overflow-hidden flex justify-center">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          onMouseMove={updatePointerX}
          onClick={handleDrop}
          onTouchStart={updatePointerX}
          onTouchMove={updatePointerX}
          onTouchEnd={handleDrop}
          className="w-full max-w-[340px] touch-none cursor-pointer"
        />

        {gameOver && (
          <div className="absolute inset-0 bg-slate-900/85 backdrop-blur-xs flex items-center justify-center p-4 z-10">
            <div className="bg-white rounded-3xl p-5 w-full max-w-xs text-center space-y-3 shadow-2xl">
              <div className="text-2xl">👑</div>
              <h3 className="text-lg font-bold text-slate-900">면류관 만들기 종료!</h3>
              <div className="text-2xl font-extrabold text-emerald-600">{score.toLocaleString()}점</div>

              {!scoreSaved ? (
                <form onSubmit={handleRecordSubmit} className="space-y-2 pt-1">
                  <label className="block text-[11px] font-bold text-slate-500">
                    학년과 이름을 적고 명예의 전당에 등록하세요!
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="학년 이름"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs text-center font-bold focus:outline-none focus:border-emerald-500"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                    🏆 면류관 명예의 전당 등록하기
                  </button>
                </form>
              ) : (
                <p className="text-xs font-bold text-emerald-700 bg-emerald-50 py-2.5 rounded-xl">
                  ✨ {playerName} 친구의 기록이 등록되었습니다!
                </p>
              )}

              <button
                onClick={resetGame}
                className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
              >
                다시 도전하기
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white space-y-2">
        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-amber-500" /> 면류관 만들기 최고 기록 TOP 5
        </div>
        <MyRecordLine rankings={rankings} gameKey="crown" unit="점" />
        {rankings.length > 0 ? (
          <div className="space-y-1.5">
            <RankingRows rankings={rankings} scoreClass="text-emerald-700" unit="점" />
          </div>
        ) : (
          <p className="text-xs text-slate-500">아직 등록된 기록이 없습니다. 첫 번째 1위에 도전해 보세요!</p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 9-B. 게임 2: 🕊️ 성령의 비둘기 비행
// ==========================================
function DoveFlightGame({ rankings, onSaveScore }) {
  const canvasRef = useRef(null);
  const [dist, setDist] = useState(0);
  const [stars, setStars] = useState(0);
  const [speedLv, setSpeedLv] = useState(1);
  const [isStarted, setIsStarted] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [playerName, setPlayerName] = useState(() => getMyName());
  const [scoreSaved, setScoreSaved] = useState(false);

  const WIDTH = 320;
  const HEIGHT = 330;

  const stRef = useRef({
    started: false,
    over: false,
    holding: false,
    birdY: HEIGHT / 2,
    birdVy: 0,
    distance: 0,
    starScore: 0,
    segments: [],
    starItems: [],
    segCounter: 0
  });

  const buildInitialTunnel = (st) => {
    st.segments = [];
    st.starItems = [];
    st.segCounter = 0;
    const segW = 20;
    for (let x = 0; x <= WIDTH + 80; x += segW) {
      st.segments.push({ x, w: segW, topH: 38, botH: 38 });
    }
  };

  const resetStandby = () => {
    const next = {
      started: false,
      over: false,
      holding: false,
      birdY: HEIGHT / 2,
      birdVy: 0,
      distance: 0,
      starScore: 0,
      segments: [],
      starItems: [],
      segCounter: 0
    };
    buildInitialTunnel(next);
    stRef.current = next;
    setDist(0);
    setStars(0);
    setSpeedLv(1);
    setIsStarted(false);
    setIsHolding(false);
    setGameOver(false);
    setScoreSaved(false);
  };

  const startGame = () => {
    stRef.current.started = true;
    setIsStarted(true);
  };

  useEffect(() => {
    resetStandby();
    let animId;

    let lastTimestamp = null;
    const loop = (timestamp) => {
      // 화면 주사율(60Hz/120Hz)과 상관없이 같은 속도로 움직이게 시간 보정
      const dt =
        lastTimestamp === null
          ? 1
          : Math.max(0.25, Math.min(2, (timestamp - lastTimestamp) / 16.667));
      lastTimestamp = timestamp;
      const st = stRef.current;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      if (st.started && !st.over) {
        const meterNow = Math.floor(st.distance);
        const speed = Math.min(5.2, 1.8 + meterNow * 0.0032);
        const lv = Math.min(5, Math.floor(meterNow / 140) + 1);
        setSpeedLv((prev) => (prev !== lv ? lv : prev));

        st.distance += speed * 0.14 * dt;
        setDist(Math.floor(st.distance));

        if (st.holding) {
          st.birdVy -= 0.36 * dt;
        } else {
          st.birdVy += 0.28 * dt;
        }
        st.birdVy = Math.max(-4.5, Math.min(4.8, st.birdVy));
        st.birdY += st.birdVy * dt;

        st.segments.forEach((s) => { s.x -= speed * dt; });
        if (st.segments.length > 0 && st.segments[0].x + st.segments[0].w < -20) {
          st.segments.shift();
        }

        const lastSeg = st.segments[st.segments.length - 1];
        if (lastSeg && lastSeg.x + lastSeg.w <= WIDTH + 40) {
          st.segCounter += 1;
          const m = Math.floor(st.distance);
          const gap = Math.max(145, 250 - m * 0.13);
          const waveAmp = Math.min(72, 22 + m * 0.06);
          const centerOffset =
            Math.sin(st.segCounter * 0.14) * waveAmp +
            Math.cos(st.segCounter * 0.06) * (waveAmp * 0.45);
          const centerY = Math.max(
            gap / 2 + 24,
            Math.min(HEIGHT - gap / 2 - 24, HEIGHT / 2 + centerOffset)
          );
          const topH = Math.max(20, centerY - gap / 2);
          const botH = Math.max(20, HEIGHT - (centerY + gap / 2));

          st.segments.push({ x: lastSeg.x + lastSeg.w, w: 20, topH, botH });

          if (st.segCounter % 11 === 0) {
            st.starItems.push({
              x: lastSeg.x + 10,
              y: centerY + (Math.random() - 0.5) * (gap * 0.4),
              collected: false
            });
          }
        }

        const birdX = 72;
        const birdR = 12;

        st.starItems.forEach((star) => {
          star.x -= speed * dt;
          if (!star.collected && Math.hypot(star.x - birdX, star.y - st.birdY) < 23) {
            star.collected = true;
            st.starScore += 20;
            setStars(st.starScore);
          }
        });
        st.starItems = st.starItems.filter((s) => s.x > -30 && !s.collected);

        for (let s of st.segments) {
          if (birdX + birdR > s.x + 3 && birdX - birdR < s.x + s.w - 3) {
            if (st.birdY - birdR < s.topH || st.birdY + birdR > HEIGHT - s.botH) {
              st.over = true;
              setGameOver(true);
              break;
            }
          }
        }
      }

      const skyGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      skyGrad.addColorStop(0, '#0284c7');
      skyGrad.addColorStop(0.55, '#7dd3fc');
      skyGrad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      st.segments.forEach((s) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(s.x, 0, s.w + 1, s.topH);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(s.x, s.topH - 5, s.w + 1, 5);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(s.x, HEIGHT - s.botH, s.w + 1, s.botH);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(s.x, HEIGHT - s.botH, s.w + 1, 5);
      });

      st.starItems.forEach((star) => {
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⭐', star.x, star.y);
      });

      const birdX = 72;
      ctx.save();
      ctx.translate(birdX, st.birdY);
      const tilt = Math.max(-0.4, Math.min(0.45, st.birdVy * 0.08));
      ctx.rotate(tilt);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.scale(-1, 1);
      ctx.font = '26px sans-serif';
      ctx.fillText('🕊️', 0, 0);
      ctx.restore();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handlePadDown = (e) => {
    if (e.cancelable) e.preventDefault();
    if (!stRef.current.started || stRef.current.over) return;
    stRef.current.holding = true;
    setIsHolding(true);
  };

  const handlePadUp = (e) => {
    if (e.cancelable) e.preventDefault();
    stRef.current.holding = false;
    setIsHolding(false);
  };

  const finalScore = dist + stars;

  const handleRecordSubmit = (e) => {
    e.preventDefault();
    if (!playerName.trim() || finalScore <= 0) return;
    saveMyName(playerName.trim());
    saveMyBest('dove', finalScore);
    onSaveScore(playerName.trim(), finalScore);
    setScoreSaved(true);
  };

  return (
    <div className="space-y-2.5">
      <div className="bg-sky-950 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-md">
        <div>
          <div className="text-[10px] text-sky-300 font-bold flex items-center gap-1.5">
            <span>비행 점수 (거리 + 별 보너스)</span>
            <span className="px-1.5 py-0.5 rounded bg-sky-500/30 text-sky-100 text-[9px]">
              속도 Lv.{speedLv}
            </span>
          </div>
          <div className="text-xl font-bold">
            {finalScore.toLocaleString()}점 <span className="text-xs font-semibold text-amber-300">({dist}m · ⭐+{stars})</span>
          </div>
        </div>
        <button
          onClick={resetStandby}
          className="flex items-center gap-1 text-xs font-bold bg-white/15 px-3 py-1.5 rounded-xl hover:bg-white/25"
        >
          <RotateCcw className="w-3.5 h-3.5" /> 다시 시작
        </button>
      </div>

      <div className="relative bg-sky-200 rounded-t-3xl border-2 border-b-0 border-slate-300 overflow-hidden flex justify-center select-none">
        <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full max-w-[340px]" />

        {!isStarted && !gameOver && (
          <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4 z-10">
            <div className="bg-white/95 rounded-3xl p-5 max-w-[240px] text-center space-y-3 shadow-xl">
              <div className="text-2xl">🕊️</div>
              <div className="text-sm font-bold text-slate-900">성령의 비둘기 비행!</div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                아래 패드를 <b>누르면 상승</b>, <b>떼면 하강</b>!<br />
                구름 벽을 피해 멀리 날아가세요.
              </p>
              <button
                type="button"
                onClick={startGame}
                className="w-full py-3 rounded-2xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700 shadow-md flex items-center justify-center gap-1.5"
              >
                <Play className="w-4 h-4 fill-current" /> 시작하기
              </button>
            </div>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 bg-slate-900/85 backdrop-blur-xs flex items-center justify-center p-4 z-10">
            <div className="bg-white rounded-3xl p-5 w-full max-w-xs text-center space-y-3 shadow-2xl">
              <div className="text-2xl">🕊️</div>
              <h3 className="text-lg font-bold text-slate-900">비행 종료!</h3>
              <div className="text-3xl font-extrabold text-sky-600">{finalScore.toLocaleString()}점</div>
              <div className="text-[11px] text-slate-500 font-semibold">비행거리 {dist}m + 황금별 {stars}점</div>

              {finalScore > 0 && !scoreSaved ? (
                <form onSubmit={handleRecordSubmit} className="space-y-2 pt-1">
                  <input
                    type="text"
                    required
                    placeholder="학년 이름"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs text-center font-bold"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold">
                    🏆 비둘기 비행 명예의 전당 등록
                  </button>
                </form>
              ) : scoreSaved ? (
                <p className="text-xs font-bold text-sky-700 bg-sky-50 py-2 rounded-xl">
                  ✨ {playerName} 친구의 {finalScore.toLocaleString()}점 등록 완료!
                </p>
              ) : null}

              <button
                onClick={resetStandby}
                className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                다시 도전하기
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onMouseDown={handlePadDown}
        onMouseUp={handlePadUp}
        onMouseLeave={handlePadUp}
        onTouchStart={handlePadDown}
        onTouchEnd={handlePadUp}
        disabled={!isStarted || gameOver}
        className={`w-full h-20 -mt-2.5 rounded-b-3xl font-bold text-sm shadow-md flex flex-col items-center justify-center gap-0.5 select-none touch-none transition ${
          !isStarted || gameOver
            ? 'bg-slate-300 text-slate-500'
            : isHolding
              ? 'bg-amber-500 text-white scale-[0.99]'
              : 'bg-sky-600 text-white'
        }`}
      >
        <span>{isHolding ? '🕊️ 날개짓 상승 중! (떼면 하강)' : '👆 여기를 누르고 있으면 떠오릅니다'}</span>
        <span className="text-[11px] font-medium text-white/85">위 하늘 통로가 손가락에 가리지 않아요!</span>
      </button>

      <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white space-y-2">
        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-sky-500" /> 성령의 비둘기 최고 기록 TOP 5
        </div>
        <MyRecordLine rankings={rankings} gameKey="dove" unit="점" />
        {rankings.length > 0 ? (
          <div className="space-y-1.5">
            <RankingRows rankings={rankings} scoreClass="text-sky-700" unit="점" />
          </div>
        ) : (
          <p className="text-xs text-slate-500">아직 등록된 기록이 없습니다. 첫 번째 파일럿에 도전해 보세요!</p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 9-C. 게임 3: 🗼 바벨탑 쌓기
// ==========================================
const TOWER_COLORS = ['#fbbf24', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];

function BabelTowerGame({ rankings, onSaveScore }) {
  const canvasRef = useRef(null);
  const lastDropTimeRef = useRef(0);
  const [floor, setFloor] = useState(0);
  const [combo, setCombo] = useState(0);
  const [speedLv, setSpeedLv] = useState(1);
  const [isStarted, setIsStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [playerName, setPlayerName] = useState(() => getMyName());
  const [scoreSaved, setScoreSaved] = useState(false);

  const WIDTH = 320;
  const HEIGHT = 330;
  const BLOCK_H = 25;

  const stRef = useRef({
    started: false,
    over: false,
    stack: [],
    cur: null,
    debris: [],
    combo: 0,
    camY: 0,
    flashText: '',
    flashTimer: 0
  });

  const resetStandby = () => {
    const baseW = 160;
    lastDropTimeRef.current = 0;
    stRef.current = {
      started: false,
      over: false,
      stack: [{ x: (WIDTH - baseW) / 2, y: HEIGHT - BLOCK_H, w: baseW, color: TOWER_COLORS[0] }],
      cur: { x: 10, y: HEIGHT - BLOCK_H * 2, w: baseW, dir: 1, speed: 1.4, color: TOWER_COLORS[1] },
      debris: [],
      combo: 0,
      camY: 0,
      flashText: '',
      flashTimer: 0
    };
    setFloor(0);
    setCombo(0);
    setSpeedLv(1);
    setIsStarted(false);
    setGameOver(false);
    setScoreSaved(false);
  };

  const startGame = () => {
    lastDropTimeRef.current = Date.now();
    stRef.current.started = true;
    setIsStarted(true);
  };

  const handlePadPress = (e) => {
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();

    const now = Date.now();
    if (now - lastDropTimeRef.current < 220) return;
    lastDropTimeRef.current = now;

    const st = stRef.current;
    if (!st.started || st.over || !st.cur) return;

    const prev = st.stack[st.stack.length - 1];
    const cur = st.cur;

    if (Math.abs(cur.x - prev.x) <= 10) {
      cur.x = prev.x;
      cur.w = prev.w;
      st.combo += 1;
      setCombo(st.combo);

      if (st.combo >= 3) {
        const grow = 8;
        const newW = Math.min(170, cur.w + grow);
        const actualGrow = newW - cur.w;
        cur.w = newW;
        cur.x = Math.max(0, Math.min(WIDTH - cur.w, cur.x - actualGrow / 2));
      }
      st.flashText = `PERFECT! ×${st.combo}`;
      st.flashTimer = 34;
    } else {
      st.combo = 0;
      setCombo(0);

      const overlapLeft = Math.max(prev.x, cur.x);
      const overlapRight = Math.min(prev.x + prev.w, cur.x + cur.w);
      const overlapW = overlapRight - overlapLeft;

      if (overlapW < 4) {
        st.debris.push({ x: cur.x, y: cur.y, w: cur.w, vy: 0, color: cur.color });
        st.over = true;
        setGameOver(true);
        return;
      }

      if (cur.x < prev.x) {
        st.debris.push({ x: cur.x, y: cur.y, w: prev.x - cur.x, vy: 0, color: cur.color });
      } else {
        st.debris.push({ x: overlapRight, y: cur.y, w: (cur.x + cur.w) - overlapRight, vy: 0, color: cur.color });
      }

      cur.x = overlapLeft;
      cur.w = overlapW;
      st.flashText = '';
    }

    st.stack.push({ x: cur.x, y: cur.y, w: cur.w, color: cur.color });
    const nextFloor = st.stack.length - 1;
    setFloor(nextFloor);

    const nextY = cur.y - BLOCK_H;
    const nextSpeed = Math.min(5.2, 1.4 + nextFloor * 0.11);
    const lv = Math.min(5, Math.floor(nextFloor / 6) + 1);
    setSpeedLv(lv);

    const startLeft = nextFloor % 2 === 0;
    st.cur = {
      x: startLeft ? 0 : WIDTH - cur.w,
      y: nextY,
      w: cur.w,
      dir: startLeft ? 1 : -1,
      speed: nextSpeed,
      color: TOWER_COLORS[st.stack.length % TOWER_COLORS.length]
    };
  };

  useEffect(() => {
    resetStandby();
    let animId;

    let lastTimestamp = null;
    const loop = (timestamp) => {
      // 화면 주사율(60Hz/120Hz)과 상관없이 같은 속도로 움직이게 시간 보정
      const dt =
        lastTimestamp === null
          ? 1
          : Math.max(0.25, Math.min(2, (timestamp - lastTimestamp) / 16.667));
      lastTimestamp = timestamp;
      const st = stRef.current;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      if (st.started && !st.over && st.cur) {
        st.cur.x += st.cur.dir * st.cur.speed * dt;
        if (st.cur.x <= 0) {
          st.cur.x = 0;
          st.cur.dir = 1;
        } else if (st.cur.x + st.cur.w >= WIDTH) {
          st.cur.x = WIDTH - st.cur.w;
          st.cur.dir = -1;
        }
      }

      const targetCam = Math.max(0, (st.stack.length - 6) * BLOCK_H);
      st.camY += (targetCam - st.camY) * (1 - Math.pow(1 - 0.14, dt));

      st.debris.forEach((d) => {
        d.vy += 0.48 * dt;
        d.y += d.vy * dt;
      });
      st.debris = st.debris.filter((d) => d.y - st.camY < HEIGHT + 60);
      if (st.flashTimer > 0) st.flashTimer -= dt;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      ctx.save();
      ctx.translate(0, st.camY);

      st.stack.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, BLOCK_H - 2, 6);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(b.x + 3, b.y + 2, Math.max(0, b.w - 6), 4);
      });

      if (!st.over && st.cur) {
        ctx.fillStyle = st.cur.color;
        ctx.beginPath();
        ctx.roundRect(st.cur.x, st.cur.y, st.cur.w, BLOCK_H - 2, 6);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      st.debris.forEach((d) => {
        ctx.fillStyle = d.color;
        ctx.globalAlpha = 0.7;
        ctx.fillRect(d.x, d.y, d.w, BLOCK_H - 2);
        ctx.globalAlpha = 1;
      });

      ctx.restore();

      if (st.flashTimer > 0 && st.flashText) {
        ctx.save();
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(st.flashText, WIDTH / 2, 54);
        ctx.restore();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleRecordSubmit = (e) => {
    e.preventDefault();
    if (!playerName.trim() || floor <= 0) return;
    saveMyName(playerName.trim());
    saveMyBest('babel', floor);
    onSaveScore(playerName.trim(), floor);
    setScoreSaved(true);
  };

  return (
    <div className="space-y-2.5">
      <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-md">
        <div>
          <div className="text-[10px] text-amber-300 font-bold flex items-center gap-1.5">
            <span>현재 쌓은 층수 · 콤보</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-100 text-[9px]">
              속도 Lv.{speedLv}
            </span>
          </div>
          <div className="text-xl font-bold">
            {floor}층 <span className="text-xs font-semibold text-emerald-300">({combo}연속 PERFECT)</span>
          </div>
        </div>
        <button
          onClick={resetStandby}
          className="flex items-center gap-1 text-xs font-bold bg-white/15 px-3 py-1.5 rounded-xl hover:bg-white/25"
        >
          <RotateCcw className="w-3.5 h-3.5" /> 다시 시작
        </button>
      </div>

      <div className="relative bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 rounded-t-3xl border-2 border-b-0 border-slate-300 overflow-hidden flex justify-center select-none">
        <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full max-w-[340px]" />

        {!isStarted && !gameOver && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4 z-10">
            <div className="bg-white/95 rounded-3xl p-5 max-w-[240px] text-center space-y-3 shadow-xl">
              <div className="text-2xl">🗼</div>
              <div className="text-sm font-bold text-slate-900">바벨탑 쌓기 준비!</div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                아래 조작 패드를 터치해 블록을 쌓으세요.<br />
                초반엔 천천히, 올라갈수록 빨라집니다!
              </p>
              <button
                type="button"
                onClick={startGame}
                className="w-full py-3 rounded-2xl bg-amber-500 text-white text-sm font-bold hover:bg-amber-600 shadow-md flex items-center justify-center gap-1.5"
              >
                <Play className="w-4 h-4 fill-current" /> 시작하기
              </button>
            </div>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 bg-slate-900/85 backdrop-blur-xs flex items-center justify-center p-4 z-10">
            <div className="bg-white rounded-3xl p-5 w-full max-w-xs text-center space-y-3 shadow-2xl">
              <div className="text-2xl">🗼</div>
              <div className="text-2xl">🗼</div>
              <h3 className="text-lg font-bold text-slate-900">바벨탑 완공!</h3>
              <div className="text-3xl font-extrabold text-amber-600">{floor}층</div>

              {floor > 0 && !scoreSaved ? (
                <form onSubmit={handleRecordSubmit} className="space-y-2 pt-1">
                  <input
                    type="text"
                    required
                    placeholder="학년 이름"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs text-center font-bold"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold">
                    🏆 바벨탑 명예의 전당 등록하기
                  </button>
                </form>
              ) : scoreSaved ? (
                <p className="text-xs font-bold text-emerald-700 bg-emerald-50 py-2 rounded-xl">
                  ✨ {playerName} 친구의 {floor}층 기록 등록 완료!
                </p>
              ) : (
                <p className="text-xs text-slate-500">1층 이상 쌓으면 기록을 등록할 수 있어요!</p>
              )}

              <button
                onClick={resetStandby}
                className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                다시 도전하기
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onPointerDown={handlePadPress}
        disabled={!isStarted || gameOver}
        className="w-full h-20 -mt-2.5 rounded-b-3xl bg-gradient-to-r from-amber-500 to-orange-500 active:from-amber-600 active:to-orange-600 disabled:from-slate-300 disabled:to-slate-400 text-white font-bold text-base shadow-md flex flex-col items-center justify-center gap-0.5 select-none touch-none transition"
      >
        <span>⬇ 여기를 터치해서 블록 내려놓기</span>
        <span className="text-[11px] font-medium text-white/85">한 번 터치에 1층씩 정확히 쌓입니다</span>
      </button>

      <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white space-y-2">
        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-amber-500" /> 바벨탑 쌓기 최고 기록 TOP 5
        </div>
        <MyRecordLine rankings={rankings} gameKey="babel" unit="층" />
        {rankings.length > 0 ? (
          <div className="space-y-1.5">
            <RankingRows rankings={rankings} scoreClass="text-amber-700" unit="층" />
          </div>
        ) : (
          <p className="text-xs text-slate-500">아직 등록된 기록이 없습니다. 첫 번째 건축가에 도전해 보세요!</p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 9-D. 게임 4: 🧩 블록 핏 (8×8 배치형 블록 퍼즐 + 5칸줄 + 2초콤보 + 화려한 삭제연출)
// ==========================================
// 기본 모양 10종. 회전·뒤집기 변형을 자동으로 만들어 총 27종이 된다.
// weight는 모양 가족 전체의 등장 비중이고, 변형끼리 나눠 가진다.
const BLOCK_BASE_SHAPES = [
  { cells: [[0, 0]], color: '#f59e0b', weight: 4 },
  { cells: [[0, 0], [0, 1]], color: '#10b981', weight: 10 },
  { cells: [[0, 0], [0, 1], [0, 2]], color: '#06b6d4', weight: 10 },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: '#3b82f6', weight: 8 },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], color: '#ef4444', weight: 4 },
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: '#8b5cf6', weight: 5 },
  { cells: [[0, 0], [1, 0], [1, 1]], color: '#ec4899', weight: 16 },
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], color: '#f97316', weight: 6 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 1]], color: '#14b8a6', weight: 3 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], color: '#e11d48', weight: 2 }
];

const normalizeBlockCells = (cells) => {
  const minR = Math.min(...cells.map((c) => c[0]));
  const minC = Math.min(...cells.map((c) => c[1]));
  return cells
    .map(([r, c]) => [r - minR, c - minC])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};

const BLOCK_SHAPES = BLOCK_BASE_SHAPES.flatMap((spec) => {
  const variants = new Map();
  let cells = spec.cells;
  for (let flip = 0; flip < 2; flip++) {
    for (let rot = 0; rot < 4; rot++) {
      const normalized = normalizeBlockCells(cells);
      variants.set(JSON.stringify(normalized), normalized);
      cells = cells.map(([r, c]) => [c, -r]);
    }
    cells = spec.cells.map(([r, c]) => [r, -c]);
  }
  const variantList = Array.from(variants.values());
  return variantList.map((variantCells) => ({
    cells: variantCells,
    color: spec.color,
    weight: spec.weight / variantList.length
  }));
});

const createEmptyBlockGrid = () => Array.from({ length: 8 }, () => Array(8).fill(null));

const createBlockPiece = (spec, idx) => ({
  uid: `${Date.now()}_${idx}_${Math.random()}`,
  cells: spec.cells,
  color: spec.color,
  rows: Math.max(...spec.cells.map((c) => c[0])) + 1,
  cols: Math.max(...spec.cells.map((c) => c[1])) + 1,
  used: false
});

const pickRandomBlockSpec = () => {
  const totalWeight = BLOCK_SHAPES.reduce((sum, shape) => sum + shape.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const shape of BLOCK_SHAPES) {
    roll -= shape.weight;
    if (roll <= 0) return shape;
  }
  return BLOCK_SHAPES[BLOCK_SHAPES.length - 1];
};

const canPlaceBlockAnywhere = (grid, piece) => {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (canPlaceBlockAt(grid, piece, r, c)) return true;
    }
  }
  return false;
};

// 이 조각을 놓아서 한 줄이라도 완성할 수 있는지
const canClearLineWithBlock = (grid, piece) => {
  for (let r0 = 0; r0 < 8; r0++) {
    for (let c0 = 0; c0 < 8; c0++) {
      if (!canPlaceBlockAt(grid, piece, r0, c0)) continue;
      const placed = grid.map((row) => [...row]);
      for (const [dr, dc] of piece.cells) placed[r0 + dr][c0 + dc] = piece.color;
      for (let r = 0; r < 8; r++) {
        if (placed[r].every((cell) => cell !== null)) return true;
      }
      for (let c = 0; c < 8; c++) {
        if (placed.every((row) => row[c] !== null)) return true;
      }
    }
  }
  return false;
};

// 완전 랜덤이 아니라 보드를 보고 뽑는다.
// - 새 3개 중 최소 2개는 지금 보드에 놓을 수 있게 보장 (운으로 즉사 방지)
// - 가끔(35%) 줄을 완성할 수 있는 조각을 하나 섞어줌
// - 그래도 잘못 놓으면 보드가 차서 결국 게임오버가 된다
const createRandomTray = (grid) => {
  const rollTray = () =>
    Array.from({ length: 3 }, (_, idx) => createBlockPiece(pickRandomBlockSpec(), idx));

  if (!grid) return rollTray();

  let tray = rollTray();
  const placeableCount = (t) => t.filter((piece) => canPlaceBlockAnywhere(grid, piece)).length;

  for (let attempt = 0; attempt < 24 && placeableCount(tray) < 2; attempt++) {
    tray = rollTray();
  }

  if (placeableCount(tray) < 2) {
    const fittingSpecs = BLOCK_SHAPES.filter((spec) =>
      canPlaceBlockAnywhere(grid, createBlockPiece(spec, 0))
    );
    if (fittingSpecs.length > 0) {
      tray = tray.map((piece, idx) => {
        if (placeableCount(tray) >= 2 || canPlaceBlockAnywhere(grid, piece)) return piece;
        const spec = fittingSpecs[Math.floor(Math.random() * fittingSpecs.length)];
        const replaced = createBlockPiece(spec, idx);
        tray = tray.map((p2, i2) => (i2 === idx ? replaced : p2));
        return replaced;
      });
    }
  }

  if (Math.random() < 0.35 && !tray.some((piece) => canClearLineWithBlock(grid, piece))) {
    const clearingSpecs = BLOCK_SHAPES.filter((spec) =>
      canClearLineWithBlock(grid, createBlockPiece(spec, 0))
    );
    if (clearingSpecs.length > 0) {
      const spec = clearingSpecs[Math.floor(Math.random() * clearingSpecs.length)];
      const replaceIdx = tray.findIndex((piece) => !canPlaceBlockAnywhere(grid, piece));
      tray = tray.map((piece, idx) =>
        idx === (replaceIdx >= 0 ? replaceIdx : 2) ? createBlockPiece(spec, idx) : piece
      );
    }
  }

  return tray;
};

const canPlaceBlockAt = (grid, piece, r0, c0) => {
  for (const [dr, dc] of piece.cells) {
    const r = r0 + dr;
    const c = c0 + dc;
    if (r < 0 || r >= 8 || c < 0 || c >= 8) return false;
    if (grid[r][c] !== null) return false;
  }
  return true;
};

const hasAnyValidMove = (grid, tray) => {
  const remaining = tray.filter((p) => !p.used);
  if (remaining.length === 0) return true;
  for (const piece of remaining) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (canPlaceBlockAt(grid, piece, r, c)) return true;
      }
    }
  }
  return false;
};

const SPEED_COMBO_WINDOW_MS = 2000;

function BlockFitGame({ rankings, onSaveScore }) {
  const boardRef = useRef(null);
  const gridRef = useRef(createEmptyBlockGrid());
  const trayRef = useRef(createRandomTray(createEmptyBlockGrid()));
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const lastPlaceAtRef = useRef(0);
  const dragRef = useRef(null);
  const clearTimerRef = useRef(null);

  const [grid, setGrid] = useState(gridRef.current);
  const [tray, setTray] = useState(trayRef.current);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [dragState, setDragState] = useState(null);
  const [burstCells, setBurstCells] = useState([]);
  const [floatingTag, setFloatingTag] = useState(null);
  const [gameOver, setGameOver] = useState(false);
  const [playerName, setPlayerName] = useState(() => getMyName());
  const [scoreSaved, setScoreSaved] = useState(false);

  const forceClearDrag = () => {
    dragRef.current = null;
    setDragState(null);
  };

  const resetGame = () => {
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    const nextGrid = createEmptyBlockGrid();
    const nextTray = createRandomTray(nextGrid);
    gridRef.current = nextGrid;
    trayRef.current = nextTray;
    scoreRef.current = 0;
    comboRef.current = 0;
    lastPlaceAtRef.current = 0;
    dragRef.current = null;
    setGrid(nextGrid);
    setTray(nextTray);
    setScore(0);
    setCombo(0);
    setDragState(null);
    setBurstCells([]);
    setFloatingTag(null);
    setGameOver(false);
    setScoreSaved(false);
  };

  useEffect(() => {
    const handleWindowCleanup = () => {
      forceClearDrag();
    };
    window.addEventListener('pointercancel', handleWindowCleanup);
    window.addEventListener('blur', handleWindowCleanup);
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      window.removeEventListener('pointercancel', handleWindowCleanup);
      window.removeEventListener('blur', handleWindowCleanup);
    };
  }, []);

  const getLiftOffset = (cellSize) => cellSize * 1.5;

  const computeDropAnchor = (piece, clientX, clientY) => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    // 보드 안쪽 여백(p-1.5=6px)과 칸 간격(gap-1=4px)을 반영한 실제 칸 간격
    const pad = 6;
    const gap = 4;
    const pitch = (rect.width - pad * 2 + gap) / 8;
    const cellSize = pitch - gap;
    const liftY = getLiftOffset(pitch);
    const targetCenterX = clientX;
    const targetCenterY = clientY - liftY;
    const pieceWidth = piece.cols * pitch - gap;
    const pieceHeight = piece.rows * pitch - gap;
    const topLeftX = targetCenterX - pieceWidth / 2;
    const topLeftY = targetCenterY - pieceHeight / 2;
    const rawC = (topLeftX - rect.left - pad) / pitch;
    const rawR = (topLeftY - rect.top - pad) / pitch;
    const c0 = Math.round(rawC);
    const r0 = Math.round(rawR);
    if (canPlaceBlockAt(gridRef.current, piece, r0, c0)) {
      return { r0, c0, valid: true, cellSize };
    }
    // 자석 보정: 바로 옆 칸에 놓을 수 있으면 가장 가까운 유효한 자리로 붙인다
    let best = null;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r0 + dr;
        const nc = c0 + dc;
        if (!canPlaceBlockAt(gridRef.current, piece, nr, nc)) continue;
        const dist = Math.abs(rawR - nr) + Math.abs(rawC - nc);
        if (!best || dist < best.dist) best = { r0: nr, c0: nc, valid: true, cellSize, dist };
      }
    }
    if (best) return best;
    return { r0, c0, valid: false, cellSize };
  };

  const handlePiecePointerDown = (e, pieceIndex) => {
    if (gameOver) return;
    const piece = trayRef.current[pieceIndex];
    if (!piece || piece.used) return;
    if (e.cancelable) e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}

    const anchor = computeDropAnchor(piece, e.clientX, e.clientY);
    const nextDrag = {
      pieceIndex,
      piece,
      clientX: e.clientX,
      clientY: e.clientY,
      anchor
    };
    dragRef.current = nextDrag;
    setDragState(nextDrag);
  };

  const handlePiecePointerMove = (e) => {
    const cur = dragRef.current;
    if (!cur) return;
    if (e.cancelable) e.preventDefault();
    const anchor = computeDropAnchor(cur.piece, e.clientX, e.clientY);
    const nextDrag = {
      ...cur,
      clientX: e.clientX,
      clientY: e.clientY,
      anchor
    };
    dragRef.current = nextDrag;
    setDragState(nextDrag);
  };

  const handlePiecePointerUp = (e) => {
    const cur = dragRef.current;
    forceClearDrag();
    if (!cur) return;

    const anchor = computeDropAnchor(cur.piece, e.clientX, e.clientY);
    if (!anchor || !anchor.valid) return;

    const placedGrid = gridRef.current.map((row) => [...row]);
    for (const [dr, dc] of cur.piece.cells) {
      placedGrid[anchor.r0 + dr][anchor.c0 + dc] = cur.piece.color;
    }

    const fullRows = [];
    const fullCols = [];
    for (let r = 0; r < 8; r++) {
      if (placedGrid[r].every((cell) => cell !== null)) fullRows.push(r);
    }
    for (let c = 0; c < 8; c++) {
      let colFull = true;
      for (let r = 0; r < 8; r++) {
        if (placedGrid[r][c] === null) {
          colFull = false;
          break;
        }
      }
      if (colFull) fullCols.push(c);
    }

    const nowMs = Date.now();
    const within2Sec = lastPlaceAtRef.current > 0 && nowMs - lastPlaceAtRef.current <= SPEED_COMBO_WINDOW_MS;
    lastPlaceAtRef.current = nowMs;

    const nextCombo = within2Sec ? comboRef.current + 1 : 1;
    comboRef.current = nextCombo;
    setCombo(nextCombo);

    const linesCleared = fullRows.length + fullCols.length;
    const placedPts = cur.piece.cells.length * 10;
    const speedBonus = nextCombo >= 2 ? (nextCombo - 1) * 15 : 0;
    const linePts =
      linesCleared > 0
        ? linesCleared * 120 + (linesCleared - 1) * 80 + (nextCombo - 1) * 35
        : 0;

    scoreRef.current += placedPts + speedBonus + linePts;
    setScore(scoreRef.current);

    const clearedGrid = placedGrid.map((row) => [...row]);
    const burstMap = new Map();

    if (linesCleared > 0) {
      for (const r of fullRows) {
        for (let c = 0; c < 8; c++) {
          burstMap.set(`${r}_${c}`, placedGrid[r][c] || cur.piece.color);
          clearedGrid[r][c] = null;
        }
      }
      for (const c of fullCols) {
        for (let r = 0; r < 8; r++) {
          burstMap.set(`${r}_${c}`, placedGrid[r][c] || cur.piece.color);
          clearedGrid[r][c] = null;
        }
      }

      const burstList = Array.from(burstMap.entries()).map(([key, color]) => {
        const [rStr, cStr] = key.split('_');
        return { key, r: Number(rStr), c: Number(cStr), color };
      });
      setBurstCells(burstList);
      setFloatingTag({
        id: nowMs,
        text:
          linesCleared > 1
            ? `${linesCleared}줄 폭발! +${linePts + speedBonus}점`
            : nextCombo >= 2
              ? `2초 콤보 ×${nextCombo}! +${linePts + speedBonus}점`
              : `줄 완성! +${linePts + speedBonus}점`
      });

      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => {
        setBurstCells([]);
        setFloatingTag(null);
      }, 480);
    } else if (nextCombo >= 2) {
      setFloatingTag({
        id: nowMs,
        text: `2초 연속 ×${nextCombo} (+${speedBonus}점)`
      });
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => {
        setFloatingTag(null);
      }, 420);
    }

    let nextTray = trayRef.current.map((p, idx) =>
      idx === cur.pieceIndex ? { ...p, used: true } : p
    );
    if (nextTray.every((p) => p.used)) {
      nextTray = createRandomTray(clearedGrid);
    }

    gridRef.current = clearedGrid;
    trayRef.current = nextTray;
    setGrid(clearedGrid);
    setTray(nextTray);

    if (!hasAnyValidMove(clearedGrid, nextTray)) {
      forceClearDrag();
      setGameOver(true);
    }
  };

  const ghostSet = useMemo(() => {
    const map = new Map();
    if (!dragState || !dragState.anchor) return map;
    const { r0, c0, valid } = dragState.anchor;
    for (const [dr, dc] of dragState.piece.cells) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r >= 0 && r < 8 && c >= 0 && c < 8) {
        map.set(`${r}_${c}`, valid ? 'valid' : 'invalid');
      }
    }
    return map;
  }, [dragState]);

  const burstSet = useMemo(() => {
    const map = new Map();
    burstCells.forEach((b) => map.set(b.key, b.color));
    return map;
  }, [burstCells]);

  const handleRecordSubmit = (e) => {
    e.preventDefault();
    if (!playerName.trim() || score <= 0) return;
    saveMyName(playerName.trim());
    saveMyBest('block', score);
    onSaveScore(playerName.trim(), score);
    setScoreSaved(true);
  };

  return (
    <div className="space-y-3 select-none">
      <style>{`
        @keyframes blockBurstPop {
          0% { transform: scale(1.18); opacity: 1; filter: brightness(1.45); }
          50% { transform: scale(1.32); opacity: 0.9; filter: brightness(1.8); }
          100% { transform: scale(0.2); opacity: 0; }
        }
        .block-burst-cell {
          animation: blockBurstPop 0.46s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-md">
        <div>
          <div className="text-[10px] text-amber-300 font-bold flex items-center gap-1.5">
            <span>블록 핏 퍼즐 점수</span>
            {combo >= 2 && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-200 text-[9px]">
                2초 콤보 ×{combo}
              </span>
            )}
          </div>
          <div className="text-xl font-bold">{score.toLocaleString()}점</div>
        </div>
        <button
          type="button"
          onClick={resetGame}
          className="flex items-center gap-1 text-xs font-bold bg-white/15 px-3 py-1.5 rounded-xl hover:bg-white/25"
        >
          <RotateCcw className="w-3.5 h-3.5" /> 다시 시작
        </button>
      </div>

      <div className="relative bg-slate-900 p-2.5 rounded-3xl shadow-inner border-2 border-slate-800 overflow-hidden">
        {floatingTag && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-extrabold shadow-lg whitespace-nowrap">
            {floatingTag.text}
          </div>
        )}

        <div
          ref={boardRef}
          className="grid grid-cols-8 gap-1 aspect-square w-full bg-slate-800/90 p-1.5 rounded-2xl relative"
        >
          {grid.map((row, r) =>
            row.map((cellColor, c) => {
              const key = `${r}_${c}`;
              const burstColor = burstSet.get(key);
              const ghost = ghostSet.get(key);
              let bgStyle = cellColor || '#1e293b';
              let extraClass = '';
              if (!cellColor && ghost === 'valid') {
                bgStyle = dragState.piece.color;
                extraClass = 'opacity-45 scale-[0.96]';
              } else if (ghost === 'invalid') {
                extraClass = 'ring-2 ring-rose-400/80';
              }

              return (
                <div key={key} className="relative rounded-md">
                  <div
                    style={{ backgroundColor: bgStyle }}
                    className={`w-full h-full rounded-md transition-transform duration-75 ${
                      cellColor ? 'shadow-2xs border border-white/25' : 'border border-slate-700/60'
                    } ${extraClass}`}
                  />
                  {burstColor && (
                    <div
                      style={{
                        backgroundColor: burstColor,
                        boxShadow: `0 0 12px ${burstColor}, 0 0 20px #fef08a`
                      }}
                      className="block-burst-cell pointer-events-none absolute inset-0 rounded-md border-2 border-white z-10"
                    />
                  )}
                </div>
              );
            })
          )}
        </div>

        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs rounded-3xl flex items-center justify-center p-4 z-20">
            <div className="bg-white rounded-3xl p-5 w-full max-w-xs text-center space-y-3 shadow-2xl">
              <div className="text-2xl">🧩</div>
              <h3 className="text-lg font-bold text-slate-900">더 이상 놓을 곳이 없어요!</h3>
              <div className="text-3xl font-extrabold text-indigo-600">{score.toLocaleString()}점</div>

              {score > 0 && !scoreSaved ? (
                <form onSubmit={handleRecordSubmit} className="space-y-2 pt-1">
                  <input
                    type="text"
                    required
                    placeholder="학년 이름"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs text-center font-bold"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">
                    🏆 블록 핏 명예의 전당 등록하기
                  </button>
                </form>
              ) : scoreSaved ? (
                <p className="text-xs font-bold text-emerald-700 bg-emerald-50 py-2 rounded-xl">
                  ✨ {playerName} 친구의 {score.toLocaleString()}점 등록 완료!
                </p>
              ) : null}

              <button
                type="button"
                onClick={resetGame}
                className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                다시 도전하기
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-white shadow-2xs">
        <div className="text-[10px] font-bold text-slate-400 text-center mb-2">
          2초 안에 이어 놓으면 스피드 콤보! (가로·세로 한 줄 완성 시 제거)
        </div>
        <div className="grid grid-cols-3 gap-2 h-24">
          {tray.map((piece, idx) => {
            const isDraggingThis = dragState?.pieceIndex === idx;
            return (
              <div
                key={piece.uid}
                onPointerDown={(e) => handlePiecePointerDown(e, idx)}
                onPointerMove={handlePiecePointerMove}
                onPointerUp={handlePiecePointerUp}
                onPointerCancel={handlePiecePointerUp}
                onLostPointerCapture={forceClearDrag}
                className={`rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing ${
                  piece.used ? 'opacity-0 pointer-events-none' : isDraggingThis ? 'opacity-25' : ''
                }`}
              >
                {!piece.used && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateRows: `repeat(${piece.rows}, 12px)`,
                      gridTemplateColumns: `repeat(${piece.cols}, 12px)`,
                      gap: '2px'
                    }}
                  >
                    {Array.from({ length: piece.rows }).map((_, r) =>
                      Array.from({ length: piece.cols }).map((__, c) => {
                        const filled = piece.cells.some((cell) => cell[0] === r && cell[1] === c);
                        return (
                          <div
                            key={`${r}_${c}`}
                            style={{ backgroundColor: filled ? piece.color : 'transparent' }}
                            className={filled ? 'rounded-[2px] border border-white/40 shadow-2xs' : ''}
                          />
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {dragState && !gameOver && (
        <div
          style={{
            position: 'fixed',
            left: dragState.clientX,
            top: dragState.clientY - getLiftOffset(dragState.anchor?.cellSize || 34),
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 60
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateRows: `repeat(${dragState.piece.rows}, ${Math.round((dragState.anchor?.cellSize || 34) * 0.92)}px)`,
              gridTemplateColumns: `repeat(${dragState.piece.cols}, ${Math.round((dragState.anchor?.cellSize || 34) * 0.92)}px)`,
              gap: '3px'
            }}
          >
            {Array.from({ length: dragState.piece.rows }).map((_, r) =>
              Array.from({ length: dragState.piece.cols }).map((__, c) => {
                const filled = dragState.piece.cells.some((cell) => cell[0] === r && cell[1] === c);
                return (
                  <div
                    key={`${r}_${c}`}
                    style={{ backgroundColor: filled ? dragState.piece.color : 'transparent' }}
                    className={filled ? 'rounded-md border border-white/60 shadow-lg' : ''}
                  />
                );
              })
            )}
          </div>
        </div>
      )}

      <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white space-y-2">
        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-indigo-500" /> 블록 핏 최고 기록 TOP 5
        </div>
        <MyRecordLine rankings={rankings} gameKey="block" unit="점" />
        {rankings.length > 0 ? (
          <div className="space-y-1.5">
            <RankingRows rankings={rankings} scoreClass="text-indigo-700" unit="점" />
          </div>
        ) : (
          <p className="text-xs text-slate-500">아직 등록된 기록이 없습니다. 첫 번째 퍼즐 마스터에 도전해 보세요!</p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 9-E. 게임 5: ⌨️ 말씀 타자 (오늘의 말씀 한 절 + 오타 있어도 계속 입력, 오타 감점)
// ==========================================
function BibleTypingGame({ dailyVerse, rankings, onSaveScore }) {
  // 들어올 때 보여주는 오늘의 말씀 한 절을 그대로 사용한다. 날짜가 바뀌면 구절도 자동으로 바뀐다.
  const reference = dailyVerse?.ref || DAILY_VERSES[0].ref;
  const fullTargetText = (dailyVerse?.verse || DAILY_VERSES[0].verse).trim().normalize('NFC');

  const [isStarted, setIsStarted] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [finalMistakeCount, setFinalMistakeCount] = useState(0);
  const [isComposing, setIsComposing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [finalSeconds, setFinalSeconds] = useState(0);
  const [playerName, setPlayerName] = useState(() => getMyName());
  const [scoreSaved, setScoreSaved] = useState(false);

  const startAtRef = useRef(0);
  const timerRef = useRef(null);
  const inputRef = useRef(null);
  const isComposingRef = useRef(false);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopTimer();
  }, []);

  const resetGame = () => {
    stopTimer();
    setIsStarted(false);
    setInputVal('');
    setElapsedMs(0);
    setFinalMistakeCount(0);
    setIsComposing(false);
    setFinished(false);
    setFinalScore(0);
    setFinalSeconds(0);
    setScoreSaved(false);
    isComposingRef.current = false;
  };

  // 시작 버튼 없이, 첫 글자를 치는 순간부터 시간이 간다.
  const startTimerOnFirstInput = () => {
    setIsStarted(true);
    startAtRef.current = Date.now();
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - startAtRef.current);
    }, 50);
  };

  // 오타는 지금 입력된 글자와 본문을 비교해 센다. 한글 조합 중인 마지막 글자는 아직 오타로 세지 않는다.
  const normalizedInput = inputVal.normalize('NFC');
  const liveMistakeCount = (() => {
    const checkLen = isComposing ? Math.max(0, normalizedInput.length - 1) : normalizedInput.length;
    let count = 0;
    for (let i = 0; i < Math.min(checkLen, fullTargetText.length); i++) {
      if (normalizedInput[i] !== fullTargetText[i]) count++;
    }
    return count;
  })();
  const mistakeCount = finished ? finalMistakeCount : liveMistakeCount;

  const finishTyping = (rawTypedText) => {
    const typedText = rawTypedText.normalize('NFC');
    stopTimer();
    const totalMs = Math.max(500, Date.now() - startAtRef.current);
    const secs = Math.round((totalMs / 1000) * 10) / 10;

    // 최종 오타는 완성된 입력문과 본문을 자리별로 비교한 값만 쓴다.
    let totalMistakes = 0;
    const compareLen = Math.max(fullTargetText.length, typedText.length);
    for (let i = 0; i < compareLen; i++) {
      if (typedText[i] !== fullTargetText[i]) totalMistakes++;
    }

    // 타수 기반 점수: 구절 길이와 무관하게 속도와 정확도로만 계산한다.
    const charsPerMinute = (fullTargetText.length / secs) * 60;
    const accuracy = Math.max(0, 1 - totalMistakes / Math.max(1, fullTargetText.length));
    const mistakePenalty = totalMistakes * 35;
    const computedScore = Math.max(50, Math.round(charsPerMinute * 5 * accuracy) - mistakePenalty);

    setFinalMistakeCount(totalMistakes);
    setFinalSeconds(secs);
    setFinalScore(computedScore);
    setFinished(true);
  };

  const handleInputChange = (e) => {
    const next = e.target.value;
    if (finished) return;
    // 붙여넣기·자동완성 등으로 한 번에 여러 글자가 들어오면 막는다.
    // 직접 타이핑은 조합 중에도 한 번에 1~2글자만 늘어난다.
    if (next.length - inputVal.length > 2) {
      alert('붙여넣기는 사용할 수 없습니다. 직접 타이핑해 주세요!');
      return;
    }
    if (!isStarted && next.length > 0) {
      startTimerOnFirstInput();
    }

    setInputVal(next);

    // 본문 길이에 닿고 마지막 글자까지 쳤을 때만 자동 완료한다.
    // 중간에 글자가 더 들어가 길이가 먼저 차도, 끝까지 쓰기 전에는 끝나지 않는다.
    const composing = isComposingRef.current || e.nativeEvent?.isComposing;
    const normalizedNext = next.normalize('NFC');
    if (
      !composing &&
      normalizedNext.length >= fullTargetText.length &&
      normalizedNext[normalizedNext.length - 1] === fullTargetText[fullTargetText.length - 1]
    ) {
      finishTyping(next);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!isStarted || finished) return;
    finishTyping(inputVal);
  };

  const handleRecordSubmit = (e) => {
    e.preventDefault();
    if (!playerName.trim() || finalScore <= 0) return;
    saveMyName(playerName.trim());
    saveMyBest('typing', finalScore);
    onSaveScore(playerName.trim(), finalScore, finalSeconds);
    setScoreSaved(true);
  };

  const renderTargetChars = () => {
    return fullTargetText.split('').map((ch, idx) => {
      let colorClass = 'text-slate-400';
      if (idx < normalizedInput.length) {
        colorClass =
          normalizedInput[idx] === ch
            ? 'text-emerald-700 font-bold'
            : 'text-rose-600 bg-rose-100/90 rounded px-[1px]';
      }
      return (
        <span key={idx} className={colorClass}>
          {ch}
        </span>
      );
    });
  };

  return (
    <div className="space-y-3">
      <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-md">
        <div>
          <div className="text-[10px] text-emerald-300 font-bold flex items-center gap-1.5">
            <span>{reference}</span>
            <span className="text-rose-300">오타 감점 -{mistakeCount * 35}점</span>
          </div>
          <div className="text-xl font-bold tabular-nums">
            {(finished ? finalSeconds : elapsedMs / 1000).toFixed(1)}초
            <span className="text-xs font-semibold text-amber-300 ml-2">
              {Math.min(normalizedInput.length, fullTargetText.length)} / {fullTargetText.length}자
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={resetGame}
          className="flex items-center gap-1 text-xs font-bold bg-white/15 px-3 py-1.5 rounded-xl hover:bg-white/25"
        >
          <RotateCcw className="w-3.5 h-3.5" /> 다시 시작
        </button>
      </div>

      <div className="bg-white/95 rounded-3xl border-2 border-slate-200 p-4 space-y-3 shadow-inner">
        {!finished && (
          <form onSubmit={handleFormSubmit} className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-[14.5px] leading-[1.85] break-keep font-verse max-h-48 overflow-y-auto">
              {renderTargetChars()}
            </div>

            <textarea
              ref={inputRef}
              rows={4}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              onPaste={(e) => {
                e.preventDefault();
                alert('붙여넣기는 사용할 수 없습니다. 직접 타이핑해 주세요!');
              }}
              onDrop={(e) => e.preventDefault()}
              value={inputVal}
              onChange={handleInputChange}
              onCompositionStart={() => {
                isComposingRef.current = true;
                setIsComposing(true);
              }}
              onCompositionEnd={(e) => {
                isComposingRef.current = false;
                setIsComposing(false);
                const next = e.currentTarget.value;
                const normalizedNext = next.normalize('NFC');
                if (
                  !finished &&
                  normalizedNext.length >= fullTargetText.length &&
                  normalizedNext[normalizedNext.length - 1] === fullTargetText[fullTargetText.length - 1]
                ) {
                  finishTyping(next);
                }
              }}
              placeholder="여기에 바로 치기 시작하세요. 첫 글자를 치는 순간부터 시간이 갑니다. 오타가 있어도 그냥 계속 치면 됩니다"
              className="w-full px-3.5 py-3 rounded-xl border border-emerald-400 bg-white text-sm font-bold leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
            >
              지금까지 입력한 내용으로 기록 완료
            </button>
          </form>
        )}

        {finished && (
          <div className="py-3 text-center space-y-3">
            <div className="text-2xl">⌨️</div>
            <h3 className="text-lg font-bold text-slate-900">말씀 타자 완료!</h3>
            <div className="space-y-0.5">
              <div className="text-3xl font-extrabold text-emerald-600">{finalScore.toLocaleString()}점</div>
              <div className="text-xs font-bold text-slate-500">
                {finalSeconds.toFixed(1)}초 · 오타 {mistakeCount}회 (-{mistakeCount * 35}점)
              </div>
            </div>

            {!scoreSaved ? (
              <form onSubmit={handleRecordSubmit} className="space-y-2 pt-1">
                <input
                  type="text"
                  required
                  placeholder="학년 이름"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs text-center font-bold"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                  🏆 말씀 타자 명예의 전당 등록하기
                </button>
              </form>
            ) : (
              <p className="text-xs font-bold text-emerald-700 bg-emerald-50 py-2 rounded-xl">
                ✨ {playerName} 친구의 {finalSeconds.toFixed(1)}초 기록 등록 완료!
              </p>
            )}

            <button
              type="button"
              onClick={resetGame}
              className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
            >
              다시 도전하기
            </button>
          </div>
        )}
      </div>

      <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white space-y-2">
        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-emerald-600" /> 말씀 타자 최고 기록 TOP 5
        </div>
        <MyRecordLine rankings={rankings} gameKey="typing" unit="점" />
        {rankings.length > 0 ? (
          <div className="space-y-1.5">
            <RankingRows rankings={rankings} scoreClass="text-emerald-700" unit="점" showSeconds />
          </div>
        ) : (
          <p className="text-xs text-slate-500">아직 등록된 기록이 없습니다. 첫 번째 타자 왕에 도전해 보세요!</p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 9-F. 게임 5종 통합 컨테이너 화면
// ==========================================
// ==========================================
// 9-F. 게임 6: 🏃 고스트 달리기 (100m 터치 대결)
// ==========================================
const RACE_GOAL = 100;
const RACE_STEP = 0.55;
const RACE_SHIRTS = ['#b45309', '#0369a1', '#be185d', '#6d28d9'];

function RaceRunnerSvg({ shirt, dim }) {
  return (
    <svg className="race-char" width="40" height="46" viewBox="0 0 56 64">
      <ellipse cx="28" cy="61" rx="15" ry="3" fill="rgba(0,0,0,.22)" />
      <g className="race-thigh-r" opacity={dim ? 0.55 : 1}>
        <rect x="23" y="33" width="6.5" height="14" rx="3.25" fill="#1e293b" />
        <g className="race-shin-r">
          <rect x="23.5" y="45" width="5.5" height="12" rx="2.75" fill="#e7c39a" />
          <rect x="23" y="55" width="10" height="4.5" rx="2.25" fill="#e5e7eb" />
        </g>
      </g>
      <g className="race-arm-r" opacity={dim ? 0.55 : 1}>
        <rect x="25" y="18" width="6" height="12" rx="3" fill={shirt} />
        <rect x="25.5" y="28" width="5" height="10" rx="2.5" fill="#e7c39a" transform="rotate(-52 28 28)" />
      </g>
      <path d="M20 34 L24 15 Q25 12 29 13 L33 15 L30 34 Z" fill={shirt} />
      <circle cx="33" cy="9" r="7.5" fill="#e7c39a" />
      <path d="M25.5 9 a7.5 7.5 0 0 1 15 0 l-2.5 1.5 a6 6 0 0 0 -10 -1 z" fill="#1f2937" />
      <g className="race-thigh-l">
        <rect x="23" y="33" width="6.5" height="14" rx="3.25" fill="#334155" />
        <g className="race-shin-l">
          <rect x="23.5" y="45" width="5.5" height="12" rx="2.75" fill="#e7c39a" />
          <rect x="23" y="55" width="10" height="4.5" rx="2.25" fill="#f8fafc" />
        </g>
      </g>
      <g className="race-arm-l">
        <rect x="25" y="18" width="6" height="12" rx="3" fill={shirt} />
        <rect x="25.5" y="28" width="5" height="10" rx="2.5" fill="#e7c39a" transform="rotate(-52 28 28)" />
      </g>
    </svg>
  );
}

const raceGhostDist = (record, elapsedMs) => {
  if (!record) return 0;
  if (Array.isArray(record.ghost) && record.ghost.length > 0) {
    let count = 0;
    for (const t of record.ghost) {
      if (t <= elapsedMs) count += 1;
      else break;
    }
    return Math.min(RACE_GOAL, count * RACE_STEP);
  }
  const totalMs = (record.seconds || 30) * 1000;
  return Math.min(RACE_GOAL, (elapsedMs / totalMs) * RACE_GOAL);
};

const raceShortName = (name) => {
  const parts = String(name || '').trim().split(/\s+/);
  return parts[parts.length - 1] || name;
};

function GhostRaceGame({ rankings, onSaveScore }) {
  const [phase, setPhase] = useState('ready'); // ready | running | finished
  const [elapsed, setElapsed] = useState(0);
  const [myDist, setMyDist] = useState(0);
  const [playerName, setPlayerName] = useState(() => getMyName());
  const [scoreSaved, setScoreSaved] = useState(false);
  const [rankExpanded, setRankExpanded] = useState(false);
  const startRef = useRef(0);
  const distRef = useRef(0);
  const shownRef = useRef(0);
  const tapTimesRef = useRef([]);
  const rafRef = useRef(null);
  const [, setTick] = useState(0);

  const sorted = [...(rankings || [])].sort((a, b) => a.seconds - b.seconds).slice(0, 10);
  const myName = getMyName();
  const myRankIdx = myName ? sorted.findIndex((r) => r.name === myName) : -1;

  // 고스트 4명: 1위 + 내 위 2명 + 내 아래 1명 (기록 없으면 1·8·9·10위)
  const ghostRecords = (() => {
    const picks = [];
    const add = (idx) => {
      if (idx >= 0 && idx < sorted.length && idx !== myRankIdx && !picks.includes(idx)) picks.push(idx);
    };
    add(0);
    if (myRankIdx >= 0) {
      add(myRankIdx - 1);
      add(myRankIdx - 2);
      add(myRankIdx + 1);
    } else {
      add(7);
      add(8);
      add(9);
    }
    let fill = 1;
    while (picks.length < 4 && fill < sorted.length) {
      add(fill);
      fill += 1;
    }
    // 다른 기록이 없으면 내 최고기록 고스트와 대결한다
    if (picks.length === 0 && myRankIdx >= 0) picks.push(myRankIdx);
    return picks.slice(0, 4).map((idx) => ({ ...sorted[idx], rank: idx + 1 }));
  })();

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const loop = () => {
    const t = Date.now() - startRef.current;
    setElapsed(t);
    shownRef.current += (distRef.current - shownRef.current) * 0.22;
    if (Math.abs(distRef.current - shownRef.current) < 0.01) shownRef.current = distRef.current;
    setTick((v) => v + 1);
    if (distRef.current >= RACE_GOAL) {
      setPhase('finished');
      return;
    }
    rafRef.current = requestAnimationFrame(loop);
  };

  const handleTap = (e) => {
    e.preventDefault();
    if (phase === 'finished') return;
    if (phase === 'ready') {
      distRef.current = 0;
      shownRef.current = 0;
      tapTimesRef.current = [];
      setMyDist(0);
      setElapsed(0);
      setScoreSaved(false);
      startRef.current = Date.now();
      setPhase('running');
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(loop);
      return;
    }
    tapTimesRef.current.push(Date.now() - startRef.current);
    distRef.current = Math.min(RACE_GOAL, distRef.current + RACE_STEP);
    setMyDist(distRef.current);
  };

  const resetGame = () => {
    cancelAnimationFrame(rafRef.current);
    distRef.current = 0;
    shownRef.current = 0;
    tapTimesRef.current = [];
    setMyDist(0);
    setElapsed(0);
    setScoreSaved(false);
    setPhase('ready');
  };

  const handleRecordSubmit = (e) => {
    e.preventDefault();
    const name = playerName.trim();
    if (!name) return;
    saveMyName(name);
    onSaveScore(name, elapsed / 1000, tapTimesRef.current);
    setScoreSaved(true);
  };

  const TRACK_H = 320;
  const PX_PER_M = 4.8;
  const cam = phase === 'ready' ? 0 : Math.max(0, Math.min(shownRef.current - 18, RACE_GOAL - 30));
  const laneOfGhost = [0, 1, 3, 4];

  const liveRows = [
    ...sorted
      .filter((r) => r.name !== myName)
      .map((r) => ({ name: r.name, d: phase === 'ready' ? 0 : raceGhostDist(r, elapsed), me: false })),
    { name: myName || '나', d: myDist, me: true }
  ].sort((a, b) => b.d - a.d).slice(0, 10);
  const myLiveRank = liveRows.findIndex((r) => r.me) + 1;

  return (
    <div className="space-y-3">
      <style>{`
        @keyframes raceThighL{0%,100%{transform:rotate(42deg)}50%{transform:rotate(-38deg)}}
        @keyframes raceThighR{0%,100%{transform:rotate(-38deg)}50%{transform:rotate(42deg)}}
        @keyframes raceShinL{0%,100%{transform:rotate(8deg)}50%{transform:rotate(78deg)}}
        @keyframes raceShinR{0%,100%{transform:rotate(78deg)}50%{transform:rotate(8deg)}}
        @keyframes raceArmL{0%,100%{transform:rotate(-40deg)}50%{transform:rotate(38deg)}}
        @keyframes raceArmR{0%,100%{transform:rotate(38deg)}50%{transform:rotate(-40deg)}}
        @keyframes raceBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
        .race-char{animation:raceBob .38s ease-in-out infinite}
        .race-thigh-l{transform-origin:26px 34px;animation:raceThighL .38s ease-in-out infinite}
        .race-thigh-r{transform-origin:26px 34px;animation:raceThighR .38s ease-in-out infinite}
        .race-shin-l{transform-origin:26px 46px;animation:raceShinL .38s ease-in-out infinite}
        .race-shin-r{transform-origin:26px 46px;animation:raceShinR .38s ease-in-out infinite}
        .race-arm-l{transform-origin:28px 19px;animation:raceArmL .38s ease-in-out infinite}
        .race-arm-r{transform-origin:28px 19px;animation:raceArmR .38s ease-in-out infinite}
      `}</style>

      <div className="bg-slate-800 rounded-3xl p-3 space-y-2.5">
        <div className="flex items-center justify-between text-white px-1">
          <span className="font-extrabold text-sm">🏃 푯대를 향해 100m</span>
          <span className="bg-white text-slate-800 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold">
            {(elapsed / 1000).toFixed(1)}초
          </span>
        </div>

        <div className="flex gap-2">
          <div
            className="flex-1 relative rounded-2xl overflow-hidden"
            style={{ height: TRACK_H, background: 'linear-gradient(180deg,#9a3412,#7c2d12)' }}
          >
            <div
              className="absolute"
              style={{
                inset: '-80px 0',
                background: 'repeating-linear-gradient(180deg,rgba(255,255,255,.05) 0 3px,transparent 3px 46px)',
                transform: `translateY(${(cam * PX_PER_M) % 46}px)`
              }}
            />
            <div className="absolute inset-0 grid grid-cols-5">
              {[0, 1, 2, 3, 4].map((lane) => (
                <div
                  key={lane}
                  className={lane < 4 ? 'border-r-2 border-dashed border-white/60' : ''}
                  style={lane === 2 ? { background: 'rgba(5,150,105,.22)' } : undefined}
                />
              ))}
            </div>
            {Array.from({ length: 11 }, (_, i) => i * 10).map((m) => {
              const y = TRACK_H - 30 - (m - cam) * PX_PER_M;
              if (y < 0 || y > TRACK_H) return null;
              const fin = m === RACE_GOAL;
              return (
                <React.Fragment key={m}>
                  <div
                    className="absolute left-0 right-0"
                    style={{ top: y, borderTop: `${fin ? 8 : 2}px solid ${fin ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.45)'}` }}
                  />
                  <span className="absolute right-1.5 text-[10px] font-bold text-white/90" style={{ top: y - 18 }}>
                    {fin ? '결승' : `${m}m`}
                  </span>
                </React.Fragment>
              );
            })}
            {ghostRecords.map((record, i) => {
              const d = phase === 'ready' ? 0 : raceGhostDist(record, elapsed);
              const y = TRACK_H - 92 - (d - cam) * PX_PER_M;
              if (y < -90 || y > TRACK_H + 10) return null;
              return (
                <div
                  key={record.name}
                  className="absolute text-center"
                  style={{ left: `${laneOfGhost[i] * 20}%`, width: '20%', top: y }}
                >
                  <span className="inline-block bg-slate-600 text-white text-[9px] font-bold rounded-full px-1.5 py-px whitespace-nowrap">
                    {record.rank}위 {raceShortName(record.name)}
                  </span>
                  <br />
                  <RaceRunnerSvg shirt={RACE_SHIRTS[i % RACE_SHIRTS.length]} dim />
                </div>
              );
            })}
            <div
              className="absolute text-center"
              style={{ left: '40%', width: '20%', top: TRACK_H - 98 - ((phase === 'ready' ? 0 : shownRef.current) - cam) * PX_PER_M }}
            >
              <span className="inline-block bg-emerald-800 text-white text-[9px] font-extrabold rounded-full px-1.5 py-px whitespace-nowrap">
                {raceShortName(myName || '나')}
              </span>
              <br />
              <RaceRunnerSvg shirt="#047857" />
            </div>
          </div>

          <div className="w-[58px] shrink-0 bg-white/10 rounded-2xl px-1.5 py-2 text-white text-[10px]">
            <div className="grid gap-[7px]">
              {liveRows.map((row, idx) => (
                <div key={`${row.name}-${idx}`} className={row.me ? 'text-emerald-300 font-extrabold' : ''}>
                  {idx + 1} {raceShortName(row.name)}
                </div>
              ))}
            </div>
          </div>
        </div>

        {phase !== 'finished' ? (
          <button
            type="button"
            onPointerDown={handleTap}
            className="w-full py-4 rounded-2xl bg-emerald-800 text-white font-extrabold text-base touch-manipulation select-none"
            style={{ WebkitUserSelect: 'none' }}
          >
            {phase === 'ready' ? '시작!' : '빠르게 터치!'}
          </button>
        ) : (
          <div className="bg-white rounded-2xl p-4 text-center space-y-2.5">
            <div className="text-lg font-extrabold text-slate-900">
              🏁 {(elapsed / 1000).toFixed(1)}초 · {myLiveRank}위
            </div>
            {!scoreSaved ? (
              <form onSubmit={handleRecordSubmit} className="space-y-2">
                <input
                  type="text"
                  required
                  placeholder="학년 이름"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs text-center font-bold focus:outline-none focus:border-emerald-500"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                  🏆 명예의 전당 등록하기
                </button>
              </form>
            ) : (
              <p className="text-xs font-bold text-emerald-700 bg-emerald-50 py-2.5 rounded-xl">
                ✨ {playerName} 친구의 기록이 등록되었습니다!
              </p>
            )}
            <button
              type="button"
              onClick={resetGame}
              className="w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
            >
              다시 도전하기
            </button>
          </div>
        )}
      </div>

      <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white space-y-2">
        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-amber-500" /> 푯대를 향해 최고 기록 TOP 5
        </div>
        {sorted.length > 0 ? (
          <div className="space-y-1.5">
            {sorted.slice(0, rankExpanded ? 10 : 5).map((r, idx) => (
              <div key={r.name} className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    idx === 0 ? 'bg-amber-400 text-white' : idx === 1 ? 'bg-slate-400 text-white' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {idx + 1}
                  </span>
                  <span className="font-bold text-slate-800">{r.name}</span>
                </div>
                <span className="font-bold text-emerald-700">{Number(r.seconds).toFixed(1)}초</span>
              </div>
            ))}
            {sorted.length > 5 && (
              <button
                type="button"
                onClick={() => setRankExpanded(!rankExpanded)}
                className="w-full py-1.5 text-[11px] font-bold text-slate-500 hover:text-slate-700"
              >
                {rankExpanded ? '접기' : '더보기'}
              </button>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500">아직 등록된 기록이 없습니다. 첫 번째 1위에 도전해 보세요!</p>
        )}
      </div>
    </div>
  );
}

function MiniGameCenter({
  crownRankings,
  doveRankings,
  babelRankings,
  blockRankings,
  typingRankings,
  raceRankings,
  dailyVerse,
  onSaveCrown,
  onSaveDove,
  onSaveBabel,
  onSaveBlock,
  onSaveTyping,
  onSaveRace,
  onBack
}) {
  const [selectedGame, setSelectedGame] = useState('crown');

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          aria-label="뒤로 가기"
          className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-indigo-700 bg-white/90 px-3 py-1 rounded-full">
          청소년부 미니게임존 🎮
        </span>
      </div>

      <div className="grid grid-cols-6 gap-1 bg-white/85 backdrop-blur-md p-1.5 rounded-2xl border border-white shadow-2xs">
        <button
          onClick={() => setSelectedGame('crown')}
          className={`py-2 px-0.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-0.5 ${
            selectedGame === 'crown'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>👑</span> 면류관
        </button>
        <button
          onClick={() => setSelectedGame('dove')}
          className={`py-2 px-0.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-0.5 ${
            selectedGame === 'dove'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>🕊️</span> 비둘기
        </button>
        <button
          onClick={() => setSelectedGame('babel')}
          className={`py-2 px-0.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-0.5 ${
            selectedGame === 'babel'
              ? 'bg-amber-500 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>🗼</span> 바벨탑
        </button>
        <button
          onClick={() => setSelectedGame('block')}
          className={`py-2 px-0.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-0.5 ${
            selectedGame === 'block'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>🧩</span> 블록핏
        </button>
        <button
          onClick={() => setSelectedGame('typing')}
          className={`py-2 px-0.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-0.5 ${
            selectedGame === 'typing'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>⌨️</span> 타자
        </button>
        <button
          onClick={() => setSelectedGame('race')}
          className={`py-2 px-0.5 rounded-xl text-[10px] font-bold transition flex flex-col items-center justify-center gap-0.5 ${
            selectedGame === 'race'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>🏃</span> 푯대
        </button>
      </div>

      {selectedGame === 'crown' && (
        <MergePuzzleGame rankings={crownRankings} onSaveScore={onSaveCrown} />
      )}
      {selectedGame === 'dove' && (
        <DoveFlightGame rankings={doveRankings} onSaveScore={onSaveDove} />
      )}
      {selectedGame === 'babel' && (
        <BabelTowerGame rankings={babelRankings} onSaveScore={onSaveBabel} />
      )}
      {selectedGame === 'block' && (
        <BlockFitGame rankings={blockRankings} onSaveScore={onSaveBlock} />
      )}
      {selectedGame === 'typing' && (
        <BibleTypingGame dailyVerse={dailyVerse} rankings={typingRankings} onSaveScore={onSaveTyping} />
      )}
      {selectedGame === 'race' && (
        <GhostRaceGame rankings={raceRankings} onSaveScore={onSaveRace} />
      )}
    </div>
  );
}

// ==========================================
// 10. 메인 애플리케이션
// ==========================================
export default function App() {
  const [publicData, setPublicData] = useState(INITIAL_PUBLIC_DATA);
  const [privateData, setPrivateData] = useState(INITIAL_PRIVATE_DATA);

  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [showVerseCard, setShowVerseCard] = useState(false);

  const [showNoticePopup, setShowNoticePopup] = useState(false);
  const [noticeActiveInput, setNoticeActiveInput] = useState(true);
  const [noticeImportantInput, setNoticeImportantInput] = useState(false);
  const [noticeTitleInput, setNoticeTitleInput] = useState('');
  const [noticeContentInput, setNoticeContentInput] = useState('');
  const importantPopupShownSigRef = useRef('');

  const [typingRefInput, setTypingRefInput] = useState(INITIAL_PUBLIC_DATA.typingData.reference);
  const [typingVersesInput, setTypingVersesInput] = useState(INITIAL_PUBLIC_DATA.typingData.verses.join('\n'));
  const [resetTypingRankingOnSave, setResetTypingRankingOnSave] = useState(true);

  const [showWelcomeBellPopup, setShowWelcomeBellPopup] = useState(false);
  const [showAlreadyOnPopup, setShowAlreadyOnPopup] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(() => {
    try {
      return localStorage.getItem('onyang_push_registered') === '1';
    } catch (_) {
      return false;
    }
  });
  const [pushBannerText, setPushBannerText] = useState('');
  const welcomeBellShownRef = useRef(false);

  const [showLuckyWinPopup, setShowLuckyWinPopup] = useState(false);
  const [luckyWinnerInput, setLuckyWinnerInput] = useState('');
  const [luckyClaimed, setLuckyClaimed] = useState(false);
  const luckyCheckedRef = useRef(false);

  const [eventPrizeInput, setEventPrizeInput] = useState('빙그레 바나나우유 ');
  const [eventMaxInput, setEventMaxInput] = useState(3);
  const [eventChanceInput, setEventChanceInput] = useState(20);

  const [pinModalRole, setPinModalRole] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [authRoles, setAuthRoles] = useState({ admin: false, praise: false, officer: false });

  const [isEditingPraise, setIsEditingPraise] = useState(false);
  const [newSong, setNewSong] = useState({ title: '', artist: '', key: '', url: '' });
  const [editingSongId, setEditingSongId] = useState(null);
  const [editSongForm, setEditSongForm] = useState({ title: '', artist: '', key: '', url: '' });

  const [isEditingOrder, setIsEditingOrder] = useState(false);
  const [isEditingCalendar, setIsEditingCalendar] = useState(false);
  const [calMonth, setCalMonth] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1); });
  const [calSelected, setCalSelected] = useState(() => getTodayStr());
  const [examForm, setExamForm] = useState({ school: '', start: '', end: '' });
  const [showExamPopup, setShowExamPopup] = useState(false);
  const [youthForm, setYouthForm] = useState({ title: '', start: '', end: '', desc: '', type: 'youth' });

  const [adminTab, setAdminTab] = useState('attendance');
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getLatestSundayStr());

  const [newFriendName, setNewFriendName] = useState('');
  const [newFriendClassId, setNewFriendClassId] = useState('m1');
  const [newStudent, setNewStudent] = useState({ name: '', birth: '', phone: '', school: '', parentName: '', parentPhone: '' });
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [editStudentForm, setEditStudentForm] = useState({ name: '', birth: '', phone: '', school: '', parentName: '', parentPhone: '', isLongAbsent: false, fixedStatus: '' });
  const [editingTeacher, setEditingTeacher] = useState(false);
  const [teacherNameInput, setTeacherNameInput] = useState('');

  const [photoTitle, setPhotoTitle] = useState('');
  const [photoDesc, setPhotoDesc] = useState('');
  const [photoFiles, setPhotoFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);

  const [quizStudentName, setQuizStudentName] = useState(() => getMyName());
  const [quizStreak, setQuizStreak] = useState(() => getQuizStreak());
  const [prayerText, setPrayerText] = useState('');
  const [messageText, setMessageText] = useState('');
  const [prayedIds, setPrayedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('onyang_prayed_ids') || '[]'); } catch (_) { return []; }
  });
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizPassage, setNewQuizPassage] = useState('');
  const [editAnswers, setEditAnswers] = useState(null);
  const [draftQuestions, setDraftQuestions] = useState([
    { type: 'choice', q: '', options: ['', '', '', ''], answer: 0, textAnswer: '' }
  ]);

  const touchStartRef = useRef({ x: 0, y: 0, active: false, mode: 'nav' });

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    } catch (_) {
      window.scrollTo(0, 0);
    }
  }, [activeTab, selectedClassId]);

  useEffect(() => {
    const stopListen = listenForegroundMessages(({ title, body }) => {
      setPushBannerText(`${title}: ${body}`);
    });
    return () => stopListen();
  }, []);

  useEffect(() => {
    if (!isLoaded || showVerseCard) return;
    const n = publicData.notice;
    if (!n || !n.isImportantPopup || !n.title?.trim()) return;

    const sig = getNoticeSignature(n);
    if (importantPopupShownSigRef.current === sig) return;

    try {
      if (sessionStorage.getItem('onyang_seen_important_notice') === sig) {
        importantPopupShownSigRef.current = sig;
        return;
      }
    } catch (_) {}

    importantPopupShownSigRef.current = sig;
    const timer = setTimeout(() => {
      setShowNoticePopup(true);
    }, 180);
    return () => clearTimeout(timer);
  }, [isLoaded, showVerseCard, publicData.notice]);

  const handleCloseNoticePopup = () => {
    const n = publicData.notice;
    if (n?.isImportantPopup && n?.title?.trim()) {
      const sig = getNoticeSignature(n);
      importantPopupShownSigRef.current = sig;
      try {
        sessionStorage.setItem('onyang_seen_important_notice', sig);
      } catch (_) {}
    }
    setShowNoticePopup(false);
  };

  const handleRegisterPush = async () => {
    const roleLabel = authRoles.admin ? 'teacher' : authRoles.officer ? 'officer' : 'student';
    const res = await requestAndSaveFcmToken(roleLabel);
    if (res.ok) {
      setPushEnabled(true);
      try {
        localStorage.setItem('onyang_push_registered', '1');
      } catch (_) {}
      setShowWelcomeBellPopup(false);
      setShowAlreadyOnPopup(false);
      alert("알림이 켜졌습니다.");
    } else {
      alert(res.reason || "알림 설정을 완료하지 못했습니다.");
    }
  };

  const handleTurnOffPush = () => {
    setPushEnabled(false);
    try {
      localStorage.removeItem('onyang_push_registered');
    } catch (_) {}
    setShowAlreadyOnPopup(false);
    alert("앱 알림 표시가 꺼졌습니다. 다시 켜려면 종 모양 버튼을 눌러주세요.");
  };

  const handleBellButtonClick = () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'denied') {
      alert("브라우저 설정에서 알림이 차단되어 있습니다. 설정에서 알림을 허용해 주세요.");
      return;
    }
    if (pushEnabled) {
      setShowAlreadyOnPopup(true);
    } else {
      handleRegisterPush();
    }
  };

  useEffect(() => {
    if (!isLoaded || showVerseCard || pushEnabled || welcomeBellShownRef.current) return;
    const today = getTodayStr();
    if (localStorage.getItem(`onyang_bell_popup_dismissed_${today}`) === '1') return;
    welcomeBellShownRef.current = true;
    const timer = setTimeout(() => {
      setShowWelcomeBellPopup(true);
    }, 300);
    return () => clearTimeout(timer);
  }, [isLoaded, showVerseCard, pushEnabled]);

  const dismissWelcomeBellToday = () => {
    try {
      localStorage.setItem(`onyang_bell_popup_dismissed_${getTodayStr()}`, '1');
    } catch (_) {}
    setShowWelcomeBellPopup(false);
  };

  const handleGoBack = () => {
    if (showNoticePopup) {
      handleCloseNoticePopup();
      return;
    }
    if (selectedPhoto) {
      setSelectedPhoto(null);
      setSelectedPhotoIdx(0);
      return;
    }
    if (pinModalRole) {
      setPinModalRole(null);
      setPinInput('');
      setPinError(false);
      return;
    }
    if (activeTab === 'admin' && selectedClassId) {
      setSelectedClassId(null);
      setEditingStudentId(null);
      setEditingTeacher(false);
      return;
    }
    if (activeTab !== 'home') {
      setActiveTab('home');
      setSelectedClassId(null);
      setIsEditingPraise(false);
      setEditingSongId(null);
      setIsEditingOrder(false);
      setIsEditingCalendar(false);
    }
  };

  const handleEdgeTouchStart = (e) => {
    if (activeTab === 'game') {
      touchStartRef.current.active = false;
      return;
    }
    const t = e.touches?.[0];
    if (!t) return;

    if (selectedPhoto && Array.isArray(selectedPhoto.urls) && selectedPhoto.urls.length > 1) {
      touchStartRef.current = { x: t.clientX, y: t.clientY, active: true, mode: 'photo' };
      return;
    }

    if (activeTab !== 'home') {
      touchStartRef.current = { x: t.clientX, y: t.clientY, active: true, mode: 'nav' };
    } else {
      touchStartRef.current.active = false;
    }
  };

  const handleEdgeTouchEnd = (e) => {
    if (!touchStartRef.current.active) return;
    const t = e.changedTouches?.[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = Math.abs(t.clientY - touchStartRef.current.y);
    const mode = touchStartRef.current.mode;
    touchStartRef.current.active = false;

    if (mode === 'photo' && selectedPhoto && Math.abs(dx) > 40 && dy < 80) {
      const imgs = selectedPhoto.urls;
      if (dx < 0) {
        setSelectedPhotoIdx((prev) => (prev + 1) % imgs.length);
      } else {
        setSelectedPhotoIdx((prev) => (prev - 1 + imgs.length) % imgs.length);
      }
      return;
    }

    if (mode === 'nav' && Math.abs(dx) > 65 && dy < 60) {
      handleGoBack();
    }
  };

  useEffect(() => {
    let isFirstCheckDone = false;
    let visitCounted = false;

    const unsubscribe = onSnapshot(
      PUBLIC_DOC_REF,
      async (snapshot) => {
        if (snapshot.exists()) {
          const raw = snapshot.data();
          const mergedLucky = raw.luckyEvent ?? INITIAL_PUBLIC_DATA.luckyEvent;
          const mergedNotice = {
            ...INITIAL_PUBLIC_DATA.notice,
            ...(raw.notice || {})
          };
          const mergedTyping = {
            ...INITIAL_PUBLIC_DATA.typingData,
            ...(raw.typingData || {})
          };

          let orderData = raw.worshipOrder ?? INITIAL_PUBLIC_DATA.worshipOrder;
          const currentWeekKey = getMondayWeekKey();

          // 주가 앞으로 넘어갈 때만 승격한다. 날짜가 뒤처진 기기가 옛 주로 되돌리며 지우는 것을 막는다.
          if (orderData.weekKey && currentWeekKey > orderData.weekKey) {
            const nextIsEmpty = !orderData.nextWeek?.prayer || orderData.nextWeek.prayer.includes('미정');
            const thisIsFilled = orderData.thisWeek?.prayer && !orderData.thisWeek.prayer.includes('미정');
            const promotedOrder = {
              weekKey: currentWeekKey,
              history: [
                {
                  weekKey: orderData.weekKey,
                  prayer: orderData.thisWeek?.prayer || '',
                  scripture: orderData.thisWeek?.scripture || '',
                  passage: orderData.thisWeek?.passage || ''
                },
                ...(orderData.history || [])
              ].slice(0, 52),
              // 다음 주가 비어 있으면 입력해 둔 이번 주 섬김이를 지우지 않고 그대로 둔다
              thisWeek: nextIsEmpty && thisIsFilled
                ? { ...orderData.thisWeek, date: '이번 주일' }
                : {
                    date: '이번 주일',
                    prayer: orderData.nextWeek?.prayer || '미정',
                    scripture: orderData.nextWeek?.scripture || '미정',
                    passage: orderData.nextWeek?.passage || '주일 예배 본문'
                  },
              nextWeek: {
                date: '다음 주일',
                prayer: '미정 (입력 필요)',
                scripture: '미정 (입력 필요)',
                passage: '본문 미정'
              }
            };
            orderData = promotedOrder;
            setDoc(PUBLIC_DOC_REF, { worshipOrder: promotedOrder }, { merge: true }).catch(() => {});
          } else if (!orderData.weekKey) {
            orderData = { ...orderData, weekKey: currentWeekKey };
            setDoc(PUBLIC_DOC_REF, { worshipOrder: orderData }, { merge: true }).catch(() => {});
          }

          if (!visitCounted) {
            visitCounted = true;
            const today = getTodayStr();
            const stats = { ...(mergedTyping.visitStats || {}) };
            stats[today] = (stats[today] || 0) + 1;
            // 최근 90일만 보관
            const cutoff = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
            Object.keys(stats).forEach((d) => { if (d < cutoff) delete stats[d]; });
            setDoc(PUBLIC_DOC_REF, { typingData: { ...mergedTyping, visitStats: stats } }, { merge: true }).catch(() => {});
          }

          setPublicData((prev) => ({
            ...prev,
            season: raw.season ?? prev.season,
            seasonOverride: raw.seasonOverride ?? prev.seasonOverride ?? null,
            notice: mergedNotice,
            typingData: mergedTyping,
            praises: raw.praises ?? prev.praises,
            calendar: raw.calendar ?? prev.calendar,
            worshipOrder: orderData,
            photos: raw.photos ?? prev.photos,
            quiz: raw.quiz ?? prev.quiz,
            gameRanking: raw.gameRanking ?? prev.gameRanking,
            doveRanking: raw.doveRanking ?? prev.doveRanking,
            babelRanking: raw.babelRanking ?? prev.babelRanking,
            blockRanking: raw.blockRanking ?? prev.blockRanking,
            typingRanking: raw.typingRanking ?? prev.typingRanking,
            luckyEvent: mergedLucky,
            monthlyBirthdays: raw.monthlyBirthdays ?? prev.monthlyBirthdays,
            prayerRequests: raw.prayerRequests ?? prev.prayerRequests
          }));
          setNoticeActiveInput(mergedNotice.active !== false);
          setNoticeImportantInput(Boolean(mergedNotice.isImportantPopup));
          setNoticeTitleInput(mergedNotice.title || '');
          setNoticeContentInput(mergedNotice.content || '');
          setTypingRefInput(mergedTyping.reference || INITIAL_PUBLIC_DATA.typingData.reference);
          setTypingVersesInput(
            Array.isArray(mergedTyping.verses) && mergedTyping.verses.length > 0
              ? mergedTyping.verses.join('\n')
              : INITIAL_PUBLIC_DATA.typingData.verses.join('\n')
          );
          setEventPrizeInput(mergedLucky.prizeName || '빙그레 바나나우유 ');
          setEventMaxInput(mergedLucky.maxWinners || 3);
          setEventChanceInput(mergedLucky.winChance || 20);
        } else if (!isFirstCheckDone) {
          isFirstCheckDone = true;
          try {
            const verifySnap = await getDoc(PUBLIC_DOC_REF);
            if (!verifySnap.exists()) {
              const initWithWeek = {
                ...INITIAL_PUBLIC_DATA,
                worshipOrder: {
                  ...INITIAL_PUBLIC_DATA.worshipOrder,
                  weekKey: getMondayWeekKey()
                }
              };
              await setDoc(PUBLIC_DOC_REF, initWithWeek);
            }
          } catch (verifyErr) {
            console.error("서버 초기 문서 확인 보류:", verifyErr);
          }
        }
        setIsLoaded(true);
      },
      (error) => {
        console.error("공개 데이터 연결 오류:", error);
        setIsLoaded(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isLoaded || luckyCheckedRef.current) return;
    luckyCheckedRef.current = true;

    const ev = publicData.luckyEvent;
    if (!ev || !ev.active) return;

    const currentWinners = Array.isArray(ev.winners) ? ev.winners : [];
    const remaining = (ev.maxWinners || 0) - currentWinners.length;
    if (remaining <= 0) return;

    const today = getTodayStr();
    const checkedKey = `onyang_lucky_checked_${today}`;
    if (localStorage.getItem(checkedKey) === 'done') return;

    localStorage.setItem(checkedKey, 'done');
    const chance = Math.min(100, Math.max(1, Number(ev.winChance) || 20));
    if (Math.random() * 100 < chance) {
      setShowLuckyWinPopup(true);
    }
  }, [isLoaded, publicData.luckyEvent]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (user && user.email === ADMIN_EMAIL) {
        setAuthRoles({ admin: true, praise: true, officer: true });
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!authRoles.admin) return;

    const unsubscribePrivate = onSnapshot(PRIVATE_DOC_REF, async (snapshot) => {
      if (snapshot.exists()) {
        const currentPriv = { ...INITIAL_PRIVATE_DATA, ...snapshot.data() };
        setPrivateData(currentPriv);
        const extractedBdays = extractCurrentMonthBirthdays(currentPriv.classes);
        await setDoc(PUBLIC_DOC_REF, { monthlyBirthdays: extractedBdays }, { merge: true });
      } else {
        try {
          const verifyPriv = await getDoc(PRIVATE_DOC_REF);
          if (!verifyPriv.exists()) {
            const legacySnap = await getDoc(PUBLIC_DOC_REF);
            const legacy = legacySnap.exists() ? legacySnap.data() : {};
            const initialPriv = {
              classes: legacy.classes || INITIAL_PRIVATE_DATA.classes,
              attendanceRecords: legacy.attendanceRecords || {}
            };
            await setDoc(PRIVATE_DOC_REF, initialPriv);
            setPrivateData(initialPriv);
          }
        } catch (err) {
          console.error("비공개 데이터 초기 확인 오류:", err);
        }
      }
    });

    return () => unsubscribePrivate();
  }, [authRoles.admin]);

  const syncPublicData = async (updatedFields) => {
    const nextData = { ...publicData, ...updatedFields };
    setPublicData(nextData);
    try {
      await setDoc(PUBLIC_DOC_REF, updatedFields, { merge: true });
    } catch (err) {
      console.error("공개 데이터 저장 실패:", err);
      alert("저장에 실패했습니다. 인터넷 연결을 확인해 주세요.");
    }
  };

  const syncPrivateData = async (updatedFields) => {
    if (!authRoles.admin) return;
    const nextData = { ...privateData, ...updatedFields };
    setPrivateData(nextData);
    try {
      await setDoc(PRIVATE_DOC_REF, updatedFields, { merge: true });
      if (updatedFields.classes) {
        const extractedBdays = extractCurrentMonthBirthdays(updatedFields.classes);
        await setDoc(PUBLIC_DOC_REF, { monthlyBirthdays: extractedBdays }, { merge: true });
      }
    } catch (err) {
      console.error("비공개 데이터 저장 실패:", err);
      alert("출석·명단 저장에 실패했습니다. 인터넷 연결을 확인해 주세요.");
    }
  };

  useEffect(() => {
    const today = getTodayStr();
    if (localStorage.getItem('onyang_verse_hidden_date') !== today) {
      setShowVerseCard(true);
    }
  }, []);

  const todayVerse = useMemo(() => {
    const now = new Date();
    const seasonal = getSeasonalVerse(now);
    if (seasonal) return seasonal;
    const startOfYear = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now - startOfYear) / (1000 * 60 * 60 * 24));
    return DAILY_VERSES[dayOfYear % DAILY_VERSES.length];
  }, []);

  const hideVerseForToday = () => {
    localStorage.setItem('onyang_verse_hidden_date', getTodayStr());
    setShowVerseCard(false);
  };

  const autoSeasonKey = getAutoSeasonKey();
  const currentSeasonKey = publicData.seasonOverride || autoSeasonKey;
  // 2026년까지는 성탄절 빨강 테마 유지, 2027년 1월부터 전례색(흰색·금색) 적용
  const CHRISTMAS_RED_2026 = {
    bannerGradient: 'from-rose-600 via-red-600 to-red-700',
    pageBg: 'from-rose-100/85 via-red-50/55 to-amber-50/40',
    outerBg: 'bg-rose-50/60',
    badgeBg: 'bg-red-950/35 text-rose-50 border-amber-200/50',
    accentText: 'text-red-600',
    accentBg: 'bg-red-600',
    softBg: 'bg-red-50',
  };
  const currentSeason = currentSeasonKey === 'christmas' && new Date() < new Date(2027, 0, 1)
    ? { ...SEASONS.christmas, ...CHRISTMAS_RED_2026 }
    : SEASONS[currentSeasonKey] || SEASONS.creation;
  const canChangeSeason = authRoles.admin || authRoles.officer;

  const handleSeasonClick = () => {
    if (!canChangeSeason) {
      setPinModalRole('season');
      return;
    }
    const keys = Object.keys(SEASONS);
    const curIdx = keys.indexOf(currentSeasonKey);
    const nextOverride = curIdx + 1 >= keys.length ? null : keys[curIdx + 1];
    syncPublicData({ seasonOverride: nextOverride });
  };

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitleInput.trim()) {
      alert("공지사항 한 줄 제목을 입력해 주세요.");
      return;
    }
    const nextNotice = {
      active: noticeActiveInput,
      isImportantPopup: noticeImportantInput,
      title: noticeTitleInput.trim(),
      content: noticeContentInput.trim()
    };
    const nextSig = getNoticeSignature(nextNotice);
    importantPopupShownSigRef.current = '';
    try {
      sessionStorage.removeItem('onyang_seen_important_notice');
    } catch (_) {}
    await syncPublicData({ notice: nextNotice });
    alert(
      noticeImportantInput
        ? `중요 공지가 저장되었습니다! (${nextSig ? '말씀카드 이후 큰 팝업으로 노출됩니다' : ''})`
        : "공지사항이 저장되었습니다!"
    );
  };

  const handleSaveTypingData = async (e) => {
    e.preventDefault();
    const refText = typingRefInput.trim();
    const verseLines = typingVersesInput
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (!refText || verseLines.length === 0) {
      alert("장절과 본문 구절을 1절 이상 입력해 주세요.");
      return;
    }

    const payload = {
      typingData: {
        reference: refText,
        verses: verseLines
      }
    };
    if (resetTypingRankingOnSave) {
      payload.typingRanking = [];
    }
    await syncPublicData(payload);
    alert(
      resetTypingRankingOnSave
        ? `말씀 타자 본문(${refText}, ${verseLines.length}절)이 저장되고 타자 랭킹이 초기화되었습니다!`
        : `말씀 타자 본문(${refText}, ${verseLines.length}절)이 저장되었습니다!`
    );
  };

  const handleClaimLuckyPrize = async (e) => {
    e.preventDefault();
    if (!luckyWinnerInput.trim()) return;
    const ev = publicData.luckyEvent || INITIAL_PUBLIC_DATA.luckyEvent;
    const prevWinners = Array.isArray(ev.winners) ? ev.winners : [];
    const nextWinners = [
      ...prevWinners,
      { name: luckyWinnerInput.trim(), time: getNowTimeStr() }
    ];
    const isSoldOut = nextWinners.length >= (ev.maxWinners || 1);
    await syncPublicData({
      luckyEvent: {
        ...ev,
        winners: nextWinners,
        active: isSoldOut ? false : ev.active
      }
    });
    setLuckyClaimed(true);
  };

  const handleSaveLuckyEvent = async (toggleActive) => {
    const ev = publicData.luckyEvent || INITIAL_PUBLIC_DATA.luckyEvent;
    const nextActive = typeof toggleActive === 'boolean' ? toggleActive : ev.active;
    await syncPublicData({
      luckyEvent: {
        ...ev,
        active: nextActive,
        prizeName: eventPrizeInput.trim() || '빙그레 바나나우유 ',
        maxWinners: Math.max(1, Number(eventMaxInput) || 1),
        winChance: Math.min(100, Math.max(1, Number(eventChanceInput) || 20))
      }
    });
    alert(nextActive ? "깜짝 간식 이벤트가 시작되었습니다!" : "이벤트 설정이 저장/종료되었습니다.");
  };

  const handleResetLuckyWinners = async () => {
    if (!window.confirm("당첨자 명단을 초기화하고 새로 이벤트를 시작할까요?")) return;
    const ev = publicData.luckyEvent || INITIAL_PUBLIC_DATA.luckyEvent;
    await syncPublicData({
      luckyEvent: {
        ...ev,
        active: true,
        prizeName: eventPrizeInput.trim() || '빙그레 바나나우유 ',
        maxWinners: Math.max(1, Number(eventMaxInput) || 1),
        winChance: Math.min(100, Math.max(1, Number(eventChanceInput) || 20)),
        winners: []
      }
    });
  };

  // 순위는 이름당 최고기록 1개만 남긴다
  const saveRankingScore = (field, currentList, name, newScore, extra = {}) => {
    const bestByName = new Map();
    (currentList || []).forEach((r) => {
      if (!bestByName.has(r.name) || r.score > bestByName.get(r.name).score) bestByName.set(r.name, r);
    });
    const existing = bestByName.get(name);
    if (existing && newScore <= existing.score) {
      // 중복만 정리해서 저장하고, 순위는 그대로 둔다
      const cleaned = Array.from(bestByName.values()).sort((a, b) => b.score - a.score).slice(0, 10);
      if (cleaned.length !== (currentList || []).length) syncPublicData({ [field]: cleaned });
      alert('아쉽다! 내 최고기록보다 낮아서 순위는 그대로예요.');
      return;
    }
    bestByName.set(name, { name, score: newScore, ...extra });
    const updated = Array.from(bestByName.values()).sort((a, b) => b.score - a.score).slice(0, 10);
    syncPublicData({ [field]: updated });
    alert(existing ? '새 최고기록! 순위가 업데이트됐어요.' : '명예의 전당에 등록됐어요!');
  };

  const handleSaveCrownScore = (name, newScore) => saveRankingScore('gameRanking', publicData.gameRanking, name, newScore);
  const handleSaveDoveScore = (name, newScore) => saveRankingScore('doveRanking', publicData.doveRanking, name, newScore);
  const handleSaveBabelScore = (name, newScore) => saveRankingScore('babelRanking', publicData.babelRanking, name, newScore);
  const handleSaveBlockScore = (name, newScore) => saveRankingScore('blockRanking', publicData.blockRanking, name, newScore);
  const handleSaveTypingScore = (name, newScore, seconds) => saveRankingScore('typingRanking', publicData.typingRanking, name, newScore, { seconds });

  // 고스트 달리기 기록은 typingData 안에 저장한다 (보안 규칙 허용 항목 재사용)
  const handleSaveRaceScore = (name, seconds, ghost) => {
    const current = publicData.typingData?.raceRanking || [];
    const bestByName = new Map();
    current.forEach((r) => {
      if (!bestByName.has(r.name) || r.seconds < bestByName.get(r.name).seconds) bestByName.set(r.name, r);
    });
    const existing = bestByName.get(name);
    if (existing && seconds >= existing.seconds) {
      alert('아쉽다! 내 최고기록보다 느려서 순위는 그대로예요.');
      return;
    }
    bestByName.set(name, { name, seconds: Math.round(seconds * 10) / 10, ghost });
    const updated = Array.from(bestByName.values()).sort((a, b) => a.seconds - b.seconds).slice(0, 10);
    syncPublicData({ typingData: { ...publicData.typingData, raceRanking: updated } });
    alert(existing ? '새 최고기록! 순위가 업데이트됐어요.' : '명예의 전당에 등록됐어요!');
  };

  const handlePinSubmit = async (e) => {
    e.preventDefault();

    if (pinModalRole === 'admin') {
      try {
        await signInWithEmailAndPassword(auth, ADMIN_EMAIL, pinInput);
        setAuthRoles({ admin: true, praise: true, officer: true });
        setPinModalRole(null);
        setPinInput('');
        setPinError(false);
        setActiveTab('admin');
      } catch (_) {
        setPinError(true);
      }
    } else if (pinModalRole === 'praise' && pinInput === CHURCH_LINKS.praisePin) {
      setAuthRoles((prev) => ({ ...prev, praise: true }));
      setPinModalRole(null);
      setPinInput('');
      setPinError(false);
      setIsEditingPraise(true);
    } else if (pinModalRole === 'officer' && (pinInput === CHURCH_LINKS.officerPin)) {
      setAuthRoles((prev) => ({ ...prev, officer: true }));
      setPinModalRole(null);
      setPinInput('');
      setPinError(false);
      setIsEditingOrder(true);
      setIsEditingCalendar(true);
    } else if (pinModalRole === 'season' && (pinInput === CHURCH_LINKS.officerPin)) {
      setAuthRoles((prev) => ({ ...prev, officer: true }));
      setPinModalRole(null);
      setPinInput('');
      setPinError(false);
      const keys = Object.keys(SEASONS);
      const curIdx = keys.indexOf(currentSeasonKey);
      const nextOverride = curIdx + 1 >= keys.length ? null : keys[curIdx + 1];
      syncPublicData({ seasonOverride: nextOverride });
    } else {
      setPinError(true);
    }
  };

  const handleAddSong = (e) => {
    e.preventDefault();
    if (!newSong.title.trim()) return;
    const songObj = {
      id: Date.now(),
      title: newSong.title.trim(),
      artist: newSong.artist.trim() || '찬양팀',
      key: newSong.key.trim() || 'Key 미정',
      url: newSong.url.trim() || `https://www.youtube.com/results?search_query=${encodeURIComponent(newSong.title.trim())}`
    };
    syncPublicData({ praises: [...publicData.praises, songObj] });
    setNewSong({ title: '', artist: '', key: '', url: '' });
  };

  const startEditingSong = (song) => {
    setEditingSongId(song.id);
    setEditSongForm({
      title: song.title || '',
      artist: song.artist || '',
      key: song.key || '',
      url: song.url || ''
    });
  };

  const handleSaveEditedSong = (songId) => {
    if (!editSongForm.title.trim()) {
      alert("찬양 제목을 입력해 주세요.");
      return;
    }
    const updatedPraises = publicData.praises.map((s) =>
      s.id === songId
        ? {
            ...s,
            title: editSongForm.title.trim(),
            artist: editSongForm.artist.trim() || '찬양팀',
            key: editSongForm.key.trim() || 'Key 미정',
            url:
              editSongForm.url.trim() ||
              `https://www.youtube.com/results?search_query=${encodeURIComponent(editSongForm.title.trim())}`
          }
        : s
    );
    syncPublicData({ praises: updatedPraises });
    setEditingSongId(null);
  };

  const handleDeleteSong = (songId) => {
    if (!window.confirm("이 찬양을 리스트에서 삭제할까요?")) return;
    if (editingSongId === songId) setEditingSongId(null);
    syncPublicData({ praises: publicData.praises.filter((s) => s.id !== songId) });
  };

  const handleResetPraises = () => {
    if (!window.confirm("찬양 목록을 새로 등록하신 3곡으로 초기화할까요?")) return;
    setEditingSongId(null);
    syncPublicData({ praises: INITIAL_PUBLIC_DATA.praises });
  };

  const handleOrderChange = (weekKey, field, val) => {
    syncPublicData({
      worshipOrder: {
        ...publicData.worshipOrder,
        weekKey: publicData.worshipOrder.weekKey || getMondayWeekKey(),
        [weekKey]: { ...publicData.worshipOrder[weekKey], [field]: val }
      }
    });
  };

  // 달력 일정: 기존 주별 카드(1월 3일 형식)도 날짜 일정으로 변환해 함께 보여준다
  const getCalendarEvents = () => {
    const now = new Date();
    const stored = (publicData.calendar || []).map((item, idx) => {
      if (item.startDate) return { ...item, _idx: idx };
      const m = String(item.date || '').match(/(\d+)월\s*(\d+)일/);
      if (!m) return null;
      let year = now.getFullYear();
      if (Number(m[1]) < now.getMonth() + 1 - 6) year += 1;
      if (Number(m[1]) > now.getMonth() + 1 + 6) year -= 1;
      const d = `${year}-${String(m[1]).padStart(2, '0')}-${String(m[2]).padStart(2, '0')}`;
      return { id: `legacy-${idx}`, type: 'youth', title: item.title || '', desc: item.desc || '', startDate: d, endDate: d, _idx: idx };
    }).filter(Boolean);
    // 매년 고정: 성탄절 바로 전 주일 성탄발표회
    const fixed = [];
    [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].forEach((y) => {
      const christmas = new Date(y, 11, 25);
      const sundayBefore = new Date(christmas.getTime() - ((christmas.getDay() || 7)) * 86400000);
      const d = `${y}-12-${String(sundayBefore.getDate()).padStart(2, '0')}`;
      fixed.push({ id: `fixed-christmas-${y}`, type: 'youth', title: '성탄발표회', desc: '', startDate: d, endDate: d, fixed: true });
    });
    fixed.push({ id: 'fixed-retreat-2027', type: 'youth', title: '겨울수련회', desc: '', startDate: '2027-02-12', endDate: '2027-02-14', fixed: true });

    // 대한민국 공휴일 (고정일 + 음력 명절 + 대체공휴일)
    const LUNAR_HOLIDAYS = {
      2026: { seollal: '2026-02-17', buddha: '2026-05-24', chuseok: '2026-09-25' },
      2027: { seollal: '2027-02-07', buddha: '2027-05-13', chuseok: '2027-09-15' }
    };
    const fmtDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].forEach((y) => {
      const holidays = [
        { date: `${y}-01-01`, title: '신정', substitute: false },
        { date: `${y}-03-01`, title: '삼일절', substitute: true },
        { date: `${y}-05-01`, title: '노동절', substitute: true },
        { date: `${y}-05-05`, title: '어린이날', substitute: true },
        { date: `${y}-06-06`, title: '현충일', substitute: false },
        { date: `${y}-07-17`, title: '제헌절', substitute: true },
        { date: `${y}-08-15`, title: '광복절', substitute: true },
        { date: `${y}-10-03`, title: '개천절', substitute: true },
        { date: `${y}-10-09`, title: '한글날', substitute: true },
        { date: `${y}-12-25`, title: '성탄절', substitute: true }
      ];
      const lunar = LUNAR_HOLIDAYS[y];
      if (lunar) {
        const addDays = (dateStr, days) => {
          const [yy, mm, dd] = dateStr.split('-').map(Number);
          return fmtDate(new Date(yy, mm - 1, dd + days));
        };
        holidays.push(
          { date: addDays(lunar.seollal, -1), title: '설날 연휴', substitute: 'sundayOnly', group: 'seollal' },
          { date: lunar.seollal, title: '설날', substitute: 'sundayOnly', group: 'seollal' },
          { date: addDays(lunar.seollal, 1), title: '설날 연휴', substitute: 'sundayOnly', group: 'seollal' },
          { date: lunar.buddha, title: '석가탄신일', substitute: true },
          { date: addDays(lunar.chuseok, -1), title: '추석 연휴', substitute: 'sundayOnly', group: 'chuseok' },
          { date: lunar.chuseok, title: '추석', substitute: 'sundayOnly', group: 'chuseok' },
          { date: addDays(lunar.chuseok, 1), title: '추석 연휴', substitute: 'sundayOnly', group: 'chuseok' }
        );
      }
      const holidayDates = new Set(holidays.map((h) => h.date));
      const substitutes = [];
      holidays.forEach((h) => {
        const [yy, mm, dd] = h.date.split('-').map(Number);
        const dow = new Date(yy, mm - 1, dd).getDay();
        const needs = h.substitute === true ? (dow === 0 || dow === 6)
          : h.substitute === 'sundayOnly' ? dow === 0 : false;
        if (!needs) return;
        let candidate = new Date(yy, mm - 1, dd + 1);
        while (candidate.getDay() === 0 || candidate.getDay() === 6 || holidayDates.has(fmtDate(candidate)) || substitutes.some((x) => x.date === fmtDate(candidate))) {
          candidate = new Date(candidate.getFullYear(), candidate.getMonth(), candidate.getDate() + 1);
        }
        substitutes.push({ date: fmtDate(candidate), title: `대체공휴일 (${h.title.replace(' 연휴', '')})` });
      });
      [...holidays, ...substitutes].forEach((h) => {
        fixed.push({ id: `holiday-${h.date}-${h.title}`, type: 'holiday', title: h.title, desc: '', startDate: h.date, endDate: h.date, fixed: true });
      });
    });
    return [...stored, ...fixed];
  };

  const saveCalendarEvents = (events) => {
    syncPublicData({
      calendar: events.filter((e) => !e.fixed).map(({ _idx, fixed, ...rest }) => rest)
    });
  };

  const handleAddExam = (e) => {
    e.preventDefault();
    if (!examForm.school.trim() || !examForm.start) { alert('학교 이름과 시작일을 입력해 주세요.'); return; }
    const events = getCalendarEvents();
    events.push({
      id: `exam-${Date.now()}`, type: 'exam', school: examForm.school.trim(),
      title: `${examForm.school.trim()} 시험기간`, desc: '',
      startDate: examForm.start, endDate: examForm.end || examForm.start
    });
    saveCalendarEvents(events);
    setExamForm({ school: '', start: '', end: '' });
    setShowExamPopup(false);
  };

  const handleAddYouthEvent = (e) => {
    e.preventDefault();
    if (!youthForm.title.trim() || !youthForm.start) { alert('일정 제목과 날짜를 입력해 주세요.'); return; }
    const events = getCalendarEvents();
    events.push({
      id: `youth-${Date.now()}`, type: youthForm.type, title: youthForm.title.trim(), desc: youthForm.desc.trim(),
      startDate: youthForm.start, endDate: youthForm.end || youthForm.start
    });
    saveCalendarEvents(events);
    setYouthForm({ title: '', start: '', end: '', desc: '', type: 'youth' });
  };

  const handleDeleteCalendarEvent = (ev) => {
    if (!window.confirm(`"${ev.title}" 일정을 삭제할까요?`)) return;
    saveCalendarEvents(getCalendarEvents().filter((e) => e.id !== ev.id));
  };

  // 출석 기록은 해당 학생 한 명분만 필드 단위로 저장한다.
  // 전체 attendanceRecords를 통째로 쓰면, 열어둔 옛 화면 상태가
  // 다른 기기/서버에서 바뀐 기록을 덮어써 버린다.
  const saveStudentRecord = async (studentId, record) => {
    if (!authRoles.admin) return;
    setPrivateData((prev) => ({
      ...prev,
      attendanceRecords: {
        ...prev.attendanceRecords,
        [selectedDate]: { ...(prev.attendanceRecords[selectedDate] || {}), [studentId]: record }
      }
    }));
    try {
      await updateDoc(PRIVATE_DOC_REF, new FieldPath('attendanceRecords', selectedDate, studentId), record);
    } catch (err) {
      console.error("출석 저장 실패:", err);
      alert("출석 저장에 실패했습니다. 인터넷 연결을 확인해 주세요.");
    }
  };

  const setStudentAttendance = (studentId, status) => {
    const dayRecord = privateData.attendanceRecords[selectedDate] || {};
    const prevStudentRec = dayRecord[studentId] || { status: '', reason: '' };
    // 같은 버튼을 다시 누르면 체크 해제 (미체크 상태로 복귀)
    const nextStatus = prevStudentRec.status === status ? '' : status;
    saveStudentRecord(studentId, { ...prevStudentRec, status: nextStatus });
  };

  const setStudentNote = (studentId, noteText) => {
    const dayRecord = privateData.attendanceRecords[selectedDate] || {};
    const prevStudentRec = dayRecord[studentId] || { status: '', reason: '' };
    saveStudentRecord(studentId, { ...prevStudentRec, reason: noteText });
  };

  const handleAddNewFriend = (e) => {
    e.preventDefault();
    const classId = selectedClassId || newFriendClassId;
    if (!newFriendName.trim() || !classId) return;
    const targetClass = privateData.classes[classId];
    const added = {
      id: 'stu_' + Date.now(),
      name: newFriendName.trim(),
      birth: '-', phone: '-', school: '-', parentName: '-', parentPhone: '-',
      isNew: true
    };
    const dayRecord = privateData.attendanceRecords[selectedDate] || {};
    syncPrivateData({
      classes: {
        ...privateData.classes,
        [classId]: { ...targetClass, students: [...targetClass.students, added] }
      },
      attendanceRecords: {
        ...privateData.attendanceRecords,
        [selectedDate]: { ...dayRecord, [added.id]: { status: 'present', reason: '' } }
      }
    });
    setNewFriendName('');
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!newStudent.name.trim() || !selectedClassId) return;
    const targetClass = privateData.classes[selectedClassId];
    const added = {
      id: 'stu_' + Date.now(),
      name: newStudent.name.trim(),
      birth: newStudent.birth.trim() || '-',
      phone: newStudent.phone.trim() || '-',
      school: newStudent.school.trim() || '-',
      parentName: newStudent.parentName.trim() || '-',
      parentPhone: newStudent.parentPhone.trim() || '-'
    };
    syncPrivateData({
      classes: {
        ...privateData.classes,
        [selectedClassId]: { ...targetClass, students: [...targetClass.students, added] }
      }
    });
    setNewStudent({ name: '', birth: '', phone: '', school: '', parentName: '', parentPhone: '' });
  };

  const startEditingStudent = (stu) => {
    setEditingStudentId(stu.id);
    setEditStudentForm({
      name: stu.name,
      birth: stu.birth === '-' ? '' : stu.birth,
      phone: stu.phone === '-' ? '' : stu.phone,
      school: !stu.school || stu.school === '-' ? '' : stu.school,
      parentName: !stu.parentName || stu.parentName === '-' ? '' : stu.parentName,
      parentPhone: !stu.parentPhone || stu.parentPhone === '-' ? '' : stu.parentPhone,
      isLongAbsent: getFixedStatus(stu) === 'long_absent',
      fixedStatus: getFixedStatus(stu),
      isNew: !!stu.isNew,
      newFriendWeekBase: Number(stu.newFriendWeekBase) || 0
    });
  };

  const handleSaveEditedStudent = (studentId) => {
    if (!editStudentForm.name.trim() || !selectedClassId) return;
    const targetClass = privateData.classes[selectedClassId];
    const updatedStudents = targetClass.students.map((s) =>
      s.id === studentId
        ? {
            ...s,
            name: editStudentForm.name.trim(),
            birth: editStudentForm.birth.trim() || '-',
            phone: editStudentForm.phone.trim() || '-',
            school: editStudentForm.school.trim() || '-',
            parentName: editStudentForm.parentName.trim() || '-',
            parentPhone: editStudentForm.parentPhone.trim() || '-',
            isLongAbsent: editStudentForm.fixedStatus === 'long_absent',
            fixedStatus: editStudentForm.fixedStatus || '',
            isNew: !!editStudentForm.isNew,
            newFriendWeekBase: Math.max(0, Number(editStudentForm.newFriendWeekBase) || 0)
          }
        : s
    );
    syncPrivateData({
      classes: {
        ...privateData.classes,
        [selectedClassId]: { ...targetClass, students: updatedStudents }
      }
    });
    setEditingStudentId(null);
  };

  const handleDeleteStudent = (studentId) => {
    if (!window.confirm("정말 이 학생을 명단에서 삭제하시겠습니까?")) return;
    const targetClass = privateData.classes[selectedClassId];
    syncPrivateData({
      classes: {
        ...privateData.classes,
        [selectedClassId]: { ...targetClass, students: targetClass.students.filter((s) => s.id !== studentId) }
      }
    });
  };

  const handleSaveTeacher = () => {
    if (!teacherNameInput.trim() || !selectedClassId) return;
    syncPrivateData({
      classes: {
        ...privateData.classes,
        [selectedClassId]: { ...privateData.classes[selectedClassId], teacher: teacherNameInput.trim() }
      }
    });
    setEditingTeacher(false);
  };

  const handlePhotoUpload = async (e) => {
    e.preventDefault();
    if (!photoTitle.trim() || photoFiles.length === 0) {
      alert("사진 제목과 이미지 파일을 1장 이상 선택해 주세요.");
      return;
    }
    setIsUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of photoFiles) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

        const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
          method: 'POST',
          body: formData
        });
        const result = await res.json();
        if (!result.secure_url) throw new Error("업로드 응답 오류");
        uploadedUrls.push(result.secure_url);
      }

      const newPhoto = {
        id: Date.now(),
        title: photoTitle.trim(),
        date: getTodayStr().replace(/-/g, '.'),
        url: uploadedUrls[0],
        urls: uploadedUrls,
        desc: photoDesc.trim() || '함께 지어져 가는 온양장로교회 청소년부 활동 사진입니다.'
      };
      await syncPublicData({ photos: [newPhoto, ...publicData.photos] });
      setPhotoTitle('');
      setPhotoDesc('');
      setPhotoFiles([]);
      alert(`사진 ${uploadedUrls.length}장이 사진첩에 성공적으로 등록되었습니다!`);
    } catch (err) {
      console.error(err);
      alert("사진 업로드 중 오류가 발생했습니다. 다시 시도해 주세요.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAlbum = async (albumId, albumTitle) => {
    if (!window.confirm(`"${albumTitle}" 사진첩 앨범을 삭제할까요?`)) return;
    const nextPhotos = (publicData.photos || []).filter((p) => p.id !== albumId);
    if (selectedPhoto?.id === albumId) {
      setSelectedPhoto(null);
      setSelectedPhotoIdx(0);
    }
    await syncPublicData({ photos: nextPhotos });
  };

  const handleQuizSubmit = (e) => {
    e.preventDefault();
    if (!quizStudentName.trim()) {
      alert("학년과 이름을 입력해 주세요! (예: 중2 이주원)");
      return;
    }
    const nameBadge = quizStudentName.trim();
    saveMyName(nameBadge);
    setQuizStreak(recordQuizStreak(publicData.quiz.title));
    const updatedCompleters = publicData.quiz.completers.includes(nameBadge)
      ? publicData.quiz.completers
      : [nameBadge, ...publicData.quiz.completers];

    syncPublicData({ quiz: { ...publicData.quiz, completers: updatedCompleters } });
    setQuizSubmitted(true);
  };

  const handleAddPrayer = () => {
    const text = prayerText.trim();
    if (!text) { alert('기도제목을 입력해 주세요.'); return; }
    const item = {
      id: Date.now(),
      kind: 'prayer',
      text: text.slice(0, 200),
      createdAt: Date.now(),
      prayCount: 0,
    };
    syncPublicData({ prayerRequests: [item, ...(publicData.prayerRequests || [])].slice(0, 200) });
    setPrayerText('');
  };

  const handleAddMessage = () => {
    const text = messageText.trim();
    if (!text) { alert('한마디를 입력해 주세요.'); return; }
    const item = {
      id: Date.now(),
      kind: 'message',
      text: text.slice(0, 100),
      createdAt: Date.now(),
      prayCount: 0,
    };
    syncPublicData({ prayerRequests: [item, ...(publicData.prayerRequests || [])].slice(0, 200) });
    setMessageText('');
  };

  const handleTogglePray = (id) => {
    const already = prayedIds.includes(id);
    const nextIds = already ? prayedIds.filter((x) => x !== id) : [...prayedIds, id];
    setPrayedIds(nextIds);
    try { localStorage.setItem('onyang_prayed_ids', JSON.stringify(nextIds)); } catch (_) {}
    const next = (publicData.prayerRequests || []).map((item) =>
      item.id === id ? { ...item, prayCount: Math.max(0, (item.prayCount || 0) + (already ? -1 : 1)) } : item
    );
    syncPublicData({ prayerRequests: next });
  };

  const handleDeletePrayer = (id) => {
    if (!window.confirm('이 글을 삭제할까요?')) return;
    syncPublicData({ prayerRequests: (publicData.prayerRequests || []).filter((item) => item.id !== id) });
  };

  const handleAddDraftQuestion = () => {
    setDraftQuestions((prev) => [
      ...prev,
      { type: 'choice', q: '', options: ['', '', '', ''], answer: 0, textAnswer: '' }
    ]);
  };

  const handleRemoveDraftQuestion = (idx) => {
    if (draftQuestions.length <= 1) return;
    setDraftQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateDraftQuestion = (idx, field, val) => {
    setDraftQuestions((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  const handleUpdateDraftOption = (qIdx, optIdx, val) => {
    setDraftQuestions((prev) =>
      prev.map((item, i) => {
        if (i !== qIdx) return item;
        const nextOpts = [...item.options];
        nextOpts[optIdx] = val;
        return { ...item, options: nextOpts };
      })
    );
  };

  const handleSaveEditedAnswers = () => {
    const questions = publicData.quiz.questions.map((q, i) => {
      const edited = editAnswers?.[i];
      if (edited === undefined) return q;
      return q.type === 'short' ? { ...q, textAnswer: String(edited).trim() } : { ...q, answer: Number(edited) };
    });
    if (questions.some((q) => q.type === 'short' && !q.textAnswer)) {
      alert('주관식 정답이 비어 있어요.');
      return;
    }
    syncPublicData({ quiz: { ...publicData.quiz, questions } });
    setEditAnswers(null);
    alert('정답만 수정했어요. 완료자 명단은 그대로예요.');
  };

  const handlePublishNewQuiz = (e) => {
    e.preventDefault();
    if (!newQuizTitle.trim() || draftQuestions.some((dq) => !dq.q.trim())) {
      alert("퀴즈 제목과 모든 문제의 질문을 입력해 주세요.");
      return;
    }
    if (draftQuestions.some((dq) => dq.type === 'short' && !dq.textAnswer.trim())) {
      alert("주관식 문제의 모범 정답을 입력해 주세요.");
      return;
    }
    const formattedQuestions = draftQuestions.map((dq) =>
      dq.type === 'short'
        ? {
            type: 'short',
            q: dq.q.trim(),
            textAnswer: dq.textAnswer.trim()
          }
        : {
            type: 'choice',
            q: dq.q.trim(),
            options: dq.options.map((o, i) => o.trim() || `보기 ${i + 1}`),
            answer: Number(dq.answer)
          }
    );

    syncPublicData({
      quiz: {
        title: newQuizTitle.trim(),
        passage: newQuizPassage.trim() || '주일 설교 본문',
        questions: formattedQuestions,
        completers: []
      }
    });
    setNewQuizTitle('');
    setNewQuizPassage('');
    setDraftQuestions([{ type: 'choice', q: '', options: ['', '', '', ''], answer: 0, textAnswer: '' }]);
    alert(`총 ${formattedQuestions.length}문제의 새 설교 퀴즈가 등록되었으며 완료자 명단이 초기화되었습니다!`);
  };

  // 표시 주차 = 출석 기록 수 + newFriendWeekBase (기록에 없는 지난 출석 보정, 없으면 0)
  const newFriendWeeks = (stu) =>
    Object.values(privateData.attendanceRecords).filter(
      (day) => day[stu.id]?.status === 'present' || day[stu.id]?.status === 'second'
    ).length + (Number(stu.newFriendWeekBase) || 0);
  const newFriendLabel = (stu) => {
    const weeks = newFriendWeeks(stu);
    return weeks >= 4 ? `새친구 ${weeks}주차 · 정식 등록` : `새친구 ${Math.max(weeks, 1)}주차`;
  };

  const dailyAttendanceSummary = useMemo(() => {
    const orderedClasses = CLASS_SEQUENTIAL_ORDER.map((id) => privateData.classes[id]).filter(Boolean);
    const allStudents = orderedClasses.flatMap((c) => c.students);
    const dayRec = privateData.attendanceRecords[selectedDate] || {};

    let presentOnly = 0;
    let secondOnly = 0;
    let absentCount = 0;
    let longAbsentCount = 0;

    allStudents.forEach((stu) => {
      const st = dayRec[stu.id]?.status || getFixedStatus(stu);
      if (st === 'present') presentOnly++;
      else if (st === 'second') secondOnly++;
      else if (st === 'long_absent') longAbsentCount++;
      else if (st === 'absent') absentCount++;
    });

    return {
      totalStudents: allStudents.length,
      totalAttended: presentOnly + secondOnly,
      presentOnly,
      secondOnly,
      absentCount,
      longAbsentCount
    };
  }, [privateData.classes, privateData.attendanceRecords, selectedDate]);

  const statsSummary = useMemo(() => {
    const orderedClasses = CLASS_SEQUENTIAL_ORDER.map((id) => privateData.classes[id]).filter(Boolean);
    const allStudents = orderedClasses.flatMap((c) => c.students.map((s) => ({ ...s, grade: c.grade })));
    const totalCount = allStudents.length;
    const dates = Object.keys(privateData.attendanceRecords).sort();
    const currentYear = new Date().getFullYear().toString();
    const currentMonth = getTodayStr().slice(0, 7);

    const isAttended = (status) => status === 'present' || status === 'second';

    const monthlyRates = Array.from({ length: 12 }, (_, idx) => {
      const mStr = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
      const mDates = dates.filter((d) => d.startsWith(mStr));
      if (mDates.length === 0 || totalCount === 0) return { month: `${idx + 1}월`, rate: 0 };
      let presentSum = 0;
      mDates.forEach((d) => {
        presentSum += Object.values(privateData.attendanceRecords[d] || {}).filter((r) => isAttended(r.status)).length;
      });
      return { month: `${idx + 1}월`, rate: Math.round((presentSum / (mDates.length * totalCount)) * 100) };
    });

    const thisMonthDates = dates.filter((d) => d.startsWith(currentMonth));
    const targetDates = thisMonthDates.length > 0 ? thisMonthDates : dates;

    let thisMonthRate = 0;
    if (thisMonthDates.length > 0 && totalCount > 0) {
      let sum = 0;
      thisMonthDates.forEach((d) => {
        sum += Object.values(privateData.attendanceRecords[d] || {}).filter((r) => isAttended(r.status)).length;
      });
      thisMonthRate = Math.round((sum / (thisMonthDates.length * totalCount)) * 100);
    }

    const classStats = orderedClasses.map((cls) => {
      const total = cls.students.length;
      if (total === 0 || targetDates.length === 0) {
        return { id: cls.id, grade: cls.grade, teacher: cls.teacher, avgPresent: 0, total, rate: 0 };
      }
      let sumPresent = 0;
      targetDates.forEach((d) => {
        const dayRec = privateData.attendanceRecords[d] || {};
        sumPresent += cls.students.filter((s) => isAttended(dayRec[s.id]?.status)).length;
      });
      const avgPresent = Math.round((sumPresent / targetDates.length) * 10) / 10;
      const rate = Math.round((sumPresent / (targetDates.length * total)) * 100);
      return { id: cls.id, grade: cls.grade, teacher: cls.teacher, avgPresent, total, rate };
    });

    const recentTwoDates = dates.slice(-2);
    const consecutiveAbsentees =
      recentTwoDates.length === 2
        ? allStudents.filter((stu) =>
            recentTwoDates.every((d) => {
              const st = privateData.attendanceRecords[d]?.[stu.id]?.status;
              return st === 'absent' || st === 'long_absent';
            })
          )
        : [];

    return {
      totalCount,
      thisMonthRate,
      monthlyRates,
      classStats,
      hasThisMonthData: thisMonthDates.length > 0,
      consecutiveAbsentees
    };
  }, [privateData.classes, privateData.attendanceRecords]);

  const downloadCSV = () => {
    const orderedClasses = CLASS_SEQUENTIAL_ORDER.map((id) => privateData.classes[id]).filter(Boolean);
    const allStudents = orderedClasses.flatMap((c) => c.students.map((s) => ({ ...s, grade: c.grade })));
    const dates = Object.keys(privateData.attendanceRecords).sort();
    let csv = '\uFEFF학년,이름,생일,연락처,총 출석(2부포함),총 결석(장결포함),출석률(%),' + dates.join(',') + '\n';

    allStudents.forEach((stu) => {
      let attendedCount = 0;
      let absentCount = 0;
      const dateCols = dates.map((d) => {
        const rec = privateData.attendanceRecords[d]?.[stu.id];
        if (!rec || !rec.status) {
          return rec?.reason ? `메모(${rec.reason.replace(/,/g, ' ')})` : '-';
        }
        const memo = rec.reason ? `(${rec.reason.replace(/,/g, ' ')})` : '';
        if (rec.status === 'present') {
          attendedCount++;
          return `출석${memo}`;
        } else if (rec.status === 'second') {
          attendedCount++;
          return `2부예배${memo}`;
        } else if (rec.status === 'long_absent') {
          absentCount++;
          return `장결자${memo}`;
        } else {
          absentCount++;
          return `결석${memo || '(사유미입력)'}`;
        }
      });

      const totalRecorded = attendedCount + absentCount;
      const rate = totalRecorded > 0 ? Math.round((attendedCount / totalRecorded) * 100) + '%' : '0%';

      const row = [
        stu.grade, stu.name, stu.birth, stu.phone,
        `${attendedCount}회`, `${absentCount}회`, rate,
        ...dateCols
      ];
      csv += row.join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `온양장로교회_청소년부_출석통계_${getTodayStr()}.csv`;
    link.click();
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-600 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <p className="text-sm font-medium">온양 청소년부 앱을 불러오는 중...</p>
      </div>
    );
  }

  const currentMonthNum = new Date().getMonth() + 1;
  const birthdayBannerData =
    publicData.monthlyBirthdays && publicData.monthlyBirthdays.month === currentMonthNum
      ? publicData.monthlyBirthdays
      : { month: currentMonthNum, list: [] };

  const luckyEv = publicData.luckyEvent || INITIAL_PUBLIC_DATA.luckyEvent;
  const luckyWinners = Array.isArray(luckyEv.winners) ? luckyEv.winners : [];
  const luckyRemaining = Math.max(0, (luckyEv.maxWinners || 0) - luckyWinners.length);

  const selectedPhotoImages = selectedPhoto
    ? (Array.isArray(selectedPhoto.urls) && selectedPhoto.urls.length > 0
        ? selectedPhoto.urls
        : [selectedPhoto.url])
    : [];

  const challengeMarqueeItems = (() => {
    const base = publicData.quiz?.completers || [];
    if (base.length === 0) return [];
    const repeated = [...base];
    while (repeated.length < 8) {
      repeated.push(...base);
    }
    return [...repeated, ...repeated];
  })();

  const noticeData = publicData.notice || INITIAL_PUBLIC_DATA.notice;

  return (
    <div
      onTouchStart={handleEdgeTouchStart}
      onTouchEnd={handleEdgeTouchEnd}
      className={`min-h-screen ${currentSeason.outerBg} transition-colors duration-700 flex justify-center relative`}
    >
      <style>{`
        .font-verse {
          font-family: 'Gowun Batang', 'Noto Serif KR', serif;
          word-break: keep-all;
        }
        .verse-card-layer {
          opacity: 1;
          transition: opacity 0.55s ease-out;
          will-change: mask-image, -webkit-mask-image, opacity;
        }
        .verse-card-dissolving {
          opacity: 0;
          pointer-events: none;
        }
        @keyframes softWaterRing {
          0% {
            transform: translate(-50%, -50%) scale(0.15);
            opacity: 0.55;
          }
          100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0;
          }
        }
        @keyframes marqueeScroll {
          0% { transform: translate3d(0%, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .animate-marquee {
          display: flex;
          width: max-content;
          animation: marqueeScroll 20s linear infinite;
          will-change: transform;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
        @keyframes seasonFall {
          0% { transform: translate3d(0, -10vh, 0) rotate(0deg); }
          50% { transform: translate3d(14px, 48vh, 0) rotate(14deg); }
          100% { transform: translate3d(-10px, 108vh, 0) rotate(-12deg); }
        }
        .season-particle {
          animation-name: seasonFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
          will-change: transform;
        }
        @keyframes dyeDrift {
          from { transform: translate(0, 0) scale(1); }
          to { transform: translate(26px, 12px) scale(1.18); }
        }
        .dye-blob {
          position: absolute;
          border-radius: 9999px;
          filter: blur(28px);
          animation: dyeDrift 9s ease-in-out infinite alternate;
          pointer-events: none;
        }
      `}</style>

      <SeasonEffectOverlay type={currentSeason.effect} />

      <div className={`w-full max-w-md min-h-screen bg-gradient-to-b ${currentSeason.pageBg} transition-all duration-700 shadow-xl flex flex-col justify-between relative overflow-x-hidden`}>

        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-100/80 px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => { setActiveTab('home'); setSelectedClassId(null); }}
            className="flex items-center gap-2 text-left"
          >
            <div className={`w-2.5 h-2.5 rounded-full ${currentSeason.accentBg} transition-colors duration-500`} />
            <span className="text-xs sm:text-sm font-bold tracking-tight text-slate-800">
              온양 청소년부에 오신 걸 환영합니다
            </span>
          </button>

          <button
            onClick={() => setShowVerseCard(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-xs font-semibold hover:bg-amber-100 transition shrink-0"
          >
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            <span>오늘의 말씀</span>
          </button>
        </header>

        {pushBannerText && (
          <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-semibold flex items-center justify-between shadow-md">
            <span className="truncate">{pushBannerText}</span>
            <button type="button" onClick={() => setPushBannerText('')} className="ml-2 text-slate-300 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 space-y-4 pb-10">

          {activeTab === 'home' && (
            <>
              <div className="rounded-3xl p-5 text-white relative overflow-hidden min-h-[172px] flex flex-col justify-between transition-all duration-500" style={{ backgroundImage: "url('https://res.cloudinary.com/epaiyax7/image/upload/v1798763132/hc9hrukiaidsmlvg4ykc.jpg')", backgroundSize: 'cover', backgroundPosition: 'center' }}>
                <div className="absolute inset-0" style={{ background: 'rgba(20,16,60,0.42)' }} />
                <div className="dye-blob" style={{ width: 190, height: 190, background: '#7c3aed', opacity: 0.65, right: -40, top: -70 }} />
                <div className="dye-blob" style={{ width: 150, height: 150, background: '#db2777', opacity: 0.6, right: 60, bottom: -90, animationDelay: '-4s' }} />
                <div className="dye-blob" style={{ width: 110, height: 110, background: '#2563eb', opacity: 0.55, left: -30, bottom: -60, animationDelay: '-2s' }} />
                <div className="flex items-center justify-between mb-3 relative z-10">
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white/25 text-white backdrop-blur-xs">
                    2027 청소년부 표어
                  </span>
                  <button
                    onClick={handleSeasonClick}
                    title={canChangeSeason ? "클릭하여 교회력 절기 변경" : "교역자·교사·임원 전용 절기 설정"}
                    className="text-[11px] font-bold px-3 py-1 rounded-full border border-white/35 bg-black/25 text-white backdrop-blur-xs transition"
                  >
                    {getSeasonWeekLabel(currentSeasonKey)}
                  </button>
                </div>

                <div className="relative z-10 mt-10">
                <h1 className="text-[22px] sm:text-2xl font-bold tracking-tight whitespace-nowrap mb-1.5">
                  예수로 물들어가는 청소년부
                </h1>
                <p className="text-xs text-white/90 leading-relaxed relative z-10">
                  "그와 같은 형상으로 변화하여 영광에서 영광에 이르니" (고후 3:18)
                </p>
                </div>
              </div>

              {noticeData.active && noticeData.title && (
                <button
                  type="button"
                  onClick={() => setShowNoticePopup(true)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-amber-200/90 shadow-2xs flex items-center justify-between gap-2 text-left hover:bg-amber-50/70 transition"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                      <Megaphone className="w-3 h-3" /> 공지
                    </span>
                    <span className="text-xs font-bold text-slate-800 truncate">
                      {noticeData.title}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              )}

              <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-slate-200/70 shadow-2xs">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                    <BookOpen className={`w-3.5 h-3.5 ${currentSeason.accentText}`} />
                    이번 주일 예배 섬김이
                  </span>
                  <button
                    onClick={() => setActiveTab('order')}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center"
                  >
                    전체보기 <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-slate-50/90 p-3 rounded-xl border border-slate-100">
                    <div className="text-[11px] text-slate-400 mb-0.5">대표기도</div>
                    <div className="text-sm font-bold text-slate-800">{publicData.worshipOrder.thisWeek.prayer}</div>
                  </div>
                  <div className="bg-slate-50/90 p-3 rounded-xl border border-slate-100">
                    <div className="text-[11px] text-slate-400 mb-0.5">성경봉독 ({publicData.worshipOrder.thisWeek.passage})</div>
                    <div className="text-sm font-bold text-slate-800">{publicData.worshipOrder.thisWeek.scripture}</div>
                  </div>
                </div>
              </div>

              <div
                onClick={() => { setActiveTab('quiz'); setQuizSubmitted(false); setQuizAnswers({}); }}
                className="cursor-pointer rounded-2xl bg-gradient-to-r from-slate-800 to-slate-900 text-white p-4 shadow-md hover:shadow-lg transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-amber-400/20 text-amber-300">
                      <Award className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-xs text-amber-300 font-semibold">주중 말씀 복습 챌린지</div>
                      <h2 className="text-sm font-bold">{publicData.quiz.title}</h2>
                    </div>
                  </div>
                  <span className="text-xs bg-white/15 px-3 py-1 rounded-full font-semibold">
                    도전하기 →
                  </span>
                </div>

                <div className="mt-3 pt-2.5 border-t border-white/10 overflow-hidden">
                  <div className="text-[10px] text-slate-400 mb-1.5">
                    이번 주 퀴즈 완료 친구들 ({publicData.quiz.completers.length}명)
                    {getMyName() && (
                      publicData.quiz.completers.includes(getMyName())
                        ? <span className="text-emerald-300 font-bold"> · 나는 완료!{quizStreak > 1 ? ` ${quizStreak}주 연속` : ''}</span>
                        : <span className="text-amber-300 font-bold"> · 나는 아직 안 했어요</span>
                    )}
                  </div>
                  {challengeMarqueeItems.length > 0 ? (
                    <div className="overflow-hidden relative w-full">
                      <div className="animate-marquee gap-2">
                        {challengeMarqueeItems.map((name, i) => (
                          <span
                            key={i}
                            className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-medium whitespace-nowrap shrink-0"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">첫 번째 퀴즈 주인공에 도전해 보세요!</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  onClick={() => setActiveTab('prayer')}
                  className="cursor-pointer rounded-2xl bg-white/95 border border-slate-200/70 p-4 shadow-2xs hover:shadow-md transition"
                >
                  <div className="text-sm font-bold text-slate-800">함께 기도해요</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    기도제목 {(publicData.prayerRequests || []).filter((i) => i.kind !== 'message').length}개
                  </div>
                  <span className={`inline-block mt-2.5 text-xs ${currentSeason.softBg} ${currentSeason.accentText} px-3 py-1.5 rounded-full font-bold`}>기도제목 남기기</span>
                </div>
                <div
                  onClick={() => setActiveTab('message')}
                  className="cursor-pointer rounded-2xl bg-white/95 border border-slate-200/70 p-4 shadow-2xs hover:shadow-md transition"
                >
                  <div className="text-sm font-bold text-slate-800">청소년부 한마디</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    한마디 {(publicData.prayerRequests || []).filter((i) => i.kind === 'message').length}개
                  </div>
                  <span className="inline-block mt-2.5 text-xs bg-sky-100 text-sky-700 px-3 py-1.5 rounded-full font-bold">한마디 남기기</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setActiveTab('praise')}
                  className="p-4 rounded-2xl bg-white/95 border border-slate-200/70 text-left hover:shadow-md transition shadow-2xs group"
                >
                  <div className={`w-10 h-10 rounded-xl ${currentSeason.softBg} ${currentSeason.accentText} flex items-center justify-center mb-3 group-hover:scale-105 transition`}>
                    <Music className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-slate-800 text-sm">이번 달 찬양</div>
                  <div className="text-xs text-slate-500 mt-0.5">곡 리스트 & 유튜브 듣기</div>
                </button>

                <button
                  onClick={() => setActiveTab('calendar')}
                  className="p-4 rounded-2xl bg-white/95 border border-slate-200/70 text-left hover:shadow-md transition shadow-2xs group"
                >
                  <div className={`w-10 h-10 rounded-xl ${currentSeason.softBg} ${currentSeason.accentText} flex items-center justify-center mb-3 group-hover:scale-105 transition`}>
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-slate-800 text-sm">청소년부 일정</div>
                  <div className="text-xs text-slate-500 mt-0.5">우리 일정 한눈에 보기</div>
                </button>

              </div>

              {birthdayBannerData.list.length > 0 && (
                <div className="rounded-2xl p-3.5 bg-white/95 border border-slate-200/70 shadow-2xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                      <Cake className="w-4 h-4 text-rose-500" />
                      {birthdayBannerData.month}월 생일을 진심으로 축하합니다! 
                    </span>
                    <span className="text-[10px] font-bold text-rose-600 bg-white/80 px-2 py-0.5 rounded-full">
                      총 {birthdayBannerData.list.length}명
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {birthdayBannerData.list.map((b, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 border border-rose-200/70 text-xs font-bold text-slate-800 shadow-2xs"
                      >
                        <span>{b.grade} {b.name}</span>
                        <span className="text-[10px] font-semibold text-rose-600">({b.birth})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div
                onClick={() => setActiveTab('game')}
                className={`cursor-pointer rounded-2xl p-4 ${currentSeason.accentBg} text-white shadow-md hover:shadow-lg transition flex items-center justify-between`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
                    🎮
                  </div>
                  <div>
                    <div className="text-sm font-bold">오늘은 누가 1등?</div>
                    <div className="text-[11px] text-white/80">미니게임 6종 · 명예의 전당 도전</div>
                  </div>
                </div>
                <span className={`text-xs bg-white ${currentSeason.accentText} px-3 py-1.5 rounded-full font-bold shrink-0`}>
                  게임하기 →
                </span>
              </div>
            </>
          )}

          {activeTab === 'game' && (
            <MiniGameCenter
              crownRankings={publicData.gameRanking || []}
              doveRankings={publicData.doveRanking || []}
              babelRankings={publicData.babelRanking || []}
              blockRankings={publicData.blockRanking || []}
              typingRankings={publicData.typingRanking || []}
              raceRankings={publicData.typingData?.raceRanking || []}
              dailyVerse={todayVerse}
              onSaveCrown={handleSaveCrownScore}
              onSaveDove={handleSaveDoveScore}
              onSaveBabel={handleSaveBabelScore}
              onSaveBlock={handleSaveBlockScore}
              onSaveTyping={handleSaveTypingScore}
              onSaveRace={handleSaveRaceScore}
              onBack={handleGoBack}
            />
          )}

          {activeTab === 'praise' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={handleGoBack}
                  aria-label="뒤로 가기"
                  className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (authRoles.praise || authRoles.admin) {
                      setIsEditingPraise(!isEditingPraise);
                      setEditingSongId(null);
                    } else {
                      setPinModalRole('praise');
                    }
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-emerald-700 border border-emerald-200 text-xs font-bold shadow-2xs"
                >
                  <Settings className="w-3.5 h-3.5" />
                  {isEditingPraise ? '편집 완료' : '찬양팀 관리'}
                </button>
              </div>

              <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white/80">
                <h2 className="text-xl font-bold text-slate-900">이번 달 찬양 리스트</h2>
                <p className="text-xs text-slate-500 mt-1">찬양을 누르면 유튜브 영상으로 바로 연결됩니다.</p>
              </div>

              {isEditingPraise && (
                <form onSubmit={handleAddSong} className="p-4 rounded-2xl bg-white/95 border border-emerald-200 space-y-2.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-900">+ 새 찬양 추가하기</span>
                    <button
                      type="button"
                      onClick={handleResetPraises}
                      className="text-[11px] text-slate-500 underline"
                    >
                      기본 3곡으로 불러오기
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="찬양 제목"
                    value={newSong.title}
                    onChange={(e) => setNewSong({ ...newSong, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="찬양팀/가수"
                      value={newSong.artist}
                      onChange={(e) => setNewSong({ ...newSong, artist: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    />
                    <input
                      type="text"
                      placeholder="코드 Key (예: G Key)"
                      value={newSong.key}
                      onChange={(e) => setNewSong({ ...newSong, key: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    />
                  </div>
                  <input
                    type="url"
                    placeholder="유튜브 링크 (선택)"
                    value={newSong.url}
                    onChange={(e) => setNewSong({ ...newSong, url: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                    찬양 리스트에 추가
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                {publicData.praises.map((song, idx) => {
                  const isEditingThis = isEditingPraise && editingSongId === song.id;

                  if (isEditingThis) {
                    return (
                      <div
                        key={song.id}
                        className="p-4 rounded-2xl bg-white border-2 border-emerald-400 space-y-2.5 shadow-sm"
                      >
                        <div className="text-xs font-bold text-emerald-800">
                          {idx + 1}번 찬양 수정
                        </div>
                        <input
                          type="text"
                          value={editSongForm.title}
                          onChange={(e) => setEditSongForm({ ...editSongForm, title: e.target.value })}
                          placeholder="찬양 제목"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={editSongForm.artist}
                            onChange={(e) => setEditSongForm({ ...editSongForm, artist: e.target.value })}
                            placeholder="찬양팀/가수"
                            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="text"
                            value={editSongForm.key}
                            onChange={(e) => setEditSongForm({ ...editSongForm, key: e.target.value })}
                            placeholder="코드 Key"
                            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <input
                          type="url"
                          value={editSongForm.url}
                          onChange={(e) => setEditSongForm({ ...editSongForm, url: e.target.value })}
                          placeholder="유튜브 링크"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        />
                        <div className="flex justify-end gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => setEditingSongId(null)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
                          >
                            취소
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditedSong(song.id)}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> 저장
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={song.id}
                      className="flex items-center justify-between p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-white/80 shadow-2xs"
                    >
                      <a
                        href={song.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 flex-1 min-w-0"
                      >
                        <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="truncate">
                          <div className="font-bold text-sm text-slate-800 truncate">{song.title}</div>
                          <div className="text-xs text-slate-500">{song.artist} · {song.key}</div>
                        </div>
                      </a>

                      {isEditingPraise ? (
                        <div className="flex items-center gap-1 ml-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingSong(song)}
                            className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl"
                            title="곡 수정"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSong(song.id)}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl"
                            title="곡 삭제"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <a
                          href={song.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-rose-600 text-xs font-bold bg-rose-50 px-2.5 py-1.5 rounded-xl ml-2 shrink-0"
                        >
                          <Youtube className="w-4 h-4" /> 듣기
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'calendar' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={handleGoBack}
                  aria-label="뒤로 가기"
                  className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (authRoles.officer || authRoles.admin) {
                      setIsEditingCalendar(!isEditingCalendar);
                    } else {
                      setPinModalRole('officer');
                    }
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-sky-700 border border-sky-200 text-xs font-bold shadow-2xs"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {isEditingCalendar ? '수정 완료' : '임원 수정'}
                </button>
              </div>

              <div className="bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-white/80 space-y-3">
                <div className="flex items-center justify-between">
                  <button onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))} className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold">‹</button>
                  <h2 className="text-lg font-bold text-slate-900">{calMonth.getFullYear()}년 {calMonth.getMonth() + 1}월</h2>
                  <button onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))} className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold">›</button>
                </div>
                <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400">
                  <span className="text-rose-500">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span className="text-sky-600">토</span>
                </div>
                <div className="grid grid-cols-7 text-center">
                  {(() => {
                    const year = calMonth.getFullYear();
                    const month = calMonth.getMonth();
                    const firstDay = new Date(year, month, 1).getDay();
                    const daysInMonth = new Date(year, month + 1, 0).getDate();
                    const events = getCalendarEvents();
                    const cells = [];
                    for (let i = 0; i < firstDay; i++) cells.push(<span key={`empty-${i}`} />);
                    for (let day = 1; day <= daysInMonth; day++) {
                      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const dayEvents = events.filter((e) => e.startDate <= dateStr && dateStr <= (e.endDate || e.startDate));
                      const hasYouth = dayEvents.some((e) => e.type === 'youth');
                      const hasExam = dayEvents.some((e) => e.type === 'exam');
                      const hasHoliday = dayEvents.some((e) => e.type === 'holiday');
                      const isToday = dateStr === getTodayStr();
                      const isSelected = dateStr === calSelected;
                      cells.push(
                        <button
                          key={dateStr}
                          onClick={() => setCalSelected(dateStr)}
                          className={`py-1.5 rounded-xl text-sm transition ${isSelected ? 'bg-slate-900 text-white font-bold' : isToday ? 'bg-emerald-100 font-bold text-emerald-800' : hasHoliday ? 'text-rose-500 font-bold' : 'text-slate-700'}`}
                        >
                          {day}
                          <span className="block mt-0.5 space-y-0.5">
                            {['youth', 'church', 'exam'].map((type) => {
                              const ev = dayEvents.find((e) => e.type === type);
                              if (!ev) return <span key={type} className="block h-1" />;
                              const isMulti = ev.endDate && ev.endDate !== ev.startDate;
                              const color = type === 'youth' ? 'bg-emerald-500' : type === 'church' ? 'bg-violet-500' : 'bg-amber-500';
                              if (!isMulti) {
                                return (
                                  <span key={type} className="flex justify-center h-1">
                                    <span className={`w-1.5 h-1 rounded-full ${color}`} />
                                  </span>
                                );
                              }
                              const isStart = dateStr === ev.startDate;
                              const isEnd = dateStr === ev.endDate;
                              return (
                                <span
                                  key={type}
                                  className={`block h-1 ${color} ${isStart ? 'ml-2 rounded-l-full' : '-ml-0.5'} ${isEnd ? 'mr-2 rounded-r-full' : '-mr-0.5'}`}
                                />
                              );
                            })}
                            <span className="flex justify-center h-1">
                              {hasHoliday && <span className="w-1.5 h-1 rounded-full bg-rose-500" />}
                            </span>
                          </span>
                        </button>
                      );
                    }
                    return cells;
                  })()}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-4 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> 청소년부</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> 시험기간</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-500" /> 교회</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> 공휴일</span>
                  </div>
                  <button
                    onClick={() => setShowExamPopup(true)}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 hover:bg-amber-200"
                  >
                    + 시험기간 입력
                  </button>
                </div>
              </div>

              <div className="bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-white/80 space-y-2">
                <div className="text-sm font-bold text-slate-900">
                  {Number(calSelected.slice(5, 7))}월 {Number(calSelected.slice(8, 10))}일
                </div>
                {getCalendarEvents().filter((e) => e.startDate <= calSelected && calSelected <= (e.endDate || e.startDate)).length === 0 ? (
                  <p className="text-xs text-slate-400">이 날은 일정이 없어요.</p>
                ) : (
                  getCalendarEvents()
                    .filter((e) => e.startDate <= calSelected && calSelected <= (e.endDate || e.startDate))
                    .map((ev) => (
                      <div key={ev.id} className="flex items-start justify-between gap-2 py-1">
                        <div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mr-1.5 ${ev.type === 'exam' ? 'bg-amber-100 text-amber-800' : ev.type === 'holiday' ? 'bg-rose-100 text-rose-700' : ev.type === 'church' ? 'bg-violet-100 text-violet-800' : 'bg-emerald-100 text-emerald-800'}`}>
                            {ev.type === 'exam' ? '시험기간' : ev.type === 'holiday' ? '공휴일' : ev.type === 'church' ? '교회' : '청소년부'}
                          </span>
                          <span className="text-sm font-bold text-slate-800">{ev.title}</span>
                          {ev.desc && <div className="text-xs text-slate-500 mt-0.5">{ev.desc}</div>}
                          {ev.endDate && ev.endDate !== ev.startDate && (
                            <div className="text-[11px] text-slate-400 mt-0.5">{ev.startDate} ~ {ev.endDate}</div>
                          )}
                        </div>
                        {!ev.fixed && (authRoles.admin || ((ev.type === 'youth' || ev.type === 'church') && authRoles.officer)) && (
                          <button onClick={() => handleDeleteCalendarEvent(ev)} className="text-[11px] text-rose-500 font-bold px-2 py-1 shrink-0">삭제</button>
                        )}
                      </div>
                    ))
                )}
              </div>


              {showExamPopup && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4" onClick={() => setShowExamPopup(false)}>
                  <form
                    onSubmit={handleAddExam}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 shadow-xl"
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-base font-bold text-slate-900">우리 학교 시험기간</div>
                      <button type="button" onClick={() => setShowExamPopup(false)} className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 font-bold">×</button>
                    </div>
                    <input
                      type="text" required placeholder="학교 이름 (예: 온양중학교)"
                      value={examForm.school}
                      onChange={(e) => setExamForm({ ...examForm, school: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                    <div className="flex items-center gap-2">
                      <input type="date" required value={examForm.start} onChange={(e) => setExamForm({ ...examForm, start: e.target.value })} className="flex-1 min-w-0 px-2 py-2.5 rounded-xl border border-slate-300 bg-white text-xs" />
                      <span className="text-slate-400 text-xs">~</span>
                      <input type="date" value={examForm.end} onChange={(e) => setExamForm({ ...examForm, end: e.target.value })} className="flex-1 min-w-0 px-2 py-2.5 rounded-xl border border-slate-300 bg-white text-xs" />
                    </div>
                    <button type="submit" className="w-full py-3 rounded-xl bg-amber-500 text-white text-sm font-bold hover:bg-amber-600">시험기간 등록</button>
                  </form>
                </div>
              )}

              {isEditingCalendar && (
                <form onSubmit={handleAddYouthEvent} className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl space-y-2.5">
                  <div className="text-sm font-bold text-slate-900">일정 추가</div>
                  <div className="flex gap-2">
                    {[['youth', '청소년부'], ['church', '교회']].map(([value, label]) => (
                      <button
                        key={value} type="button"
                        onClick={() => setYouthForm({ ...youthForm, type: value })}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border ${youthForm.type === value ? (value === 'church' ? 'bg-violet-600 text-white border-violet-600' : 'bg-emerald-600 text-white border-emerald-600') : 'bg-white text-slate-500 border-slate-300'}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text" required placeholder="일정 제목"
                    value={youthForm.title}
                    onChange={(e) => setYouthForm({ ...youthForm, title: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-emerald-300 bg-white text-sm"
                  />
                  <input
                    type="text" placeholder="설명 (선택)"
                    value={youthForm.desc}
                    onChange={(e) => setYouthForm({ ...youthForm, desc: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-emerald-300 bg-white text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <input type="date" required value={youthForm.start} onChange={(e) => setYouthForm({ ...youthForm, start: e.target.value })} className="flex-1 min-w-0 px-2 py-2.5 rounded-xl border border-emerald-300 bg-white text-xs" />
                    <span className="text-slate-400 text-xs">~</span>
                    <input type="date" value={youthForm.end} onChange={(e) => setYouthForm({ ...youthForm, end: e.target.value })} className="flex-1 min-w-0 px-2 py-2.5 rounded-xl border border-emerald-300 bg-white text-xs" />
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700">일정 등록</button>
                </form>
              )}
            </div>
          )}

          {activeTab === 'order' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={handleGoBack}
                  aria-label="뒤로 가기"
                  className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (authRoles.officer || authRoles.admin) {
                      setIsEditingOrder(!isEditingOrder);
                    } else {
                      setPinModalRole('officer');
                    }
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-amber-800 border border-amber-200 text-xs font-bold shadow-2xs"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {isEditingOrder ? '수정 완료' : '임원 수정'}
                </button>
              </div>

              <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white/80">
                <h2 className="text-xl font-bold text-slate-900">성경봉독 및 대표기도</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">매주 월요일이 되면 다음 주일 섬김이가 이번 주일로 자동 이동합니다.</p>
              </div>

              {['thisWeek', 'nextWeek'].map((wk) => {
                const isThis = wk === 'thisWeek';
                const orderObj = publicData.worshipOrder[wk];
                return (
                  <div
                    key={wk}
                    className="p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-white/80 space-y-3 shadow-2xs"
                  >
                    <div className={`text-xs font-bold ${isThis ? currentSeason.accentText : 'text-slate-500'}`}>
                      {isThis ? '이번 주일 예배 순서' : '다음 주일 예고'}
                    </div>
                    <div className="bg-slate-50/80 p-3.5 rounded-xl space-y-2.5 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 shrink-0">대표기도</span>
                        {isEditingOrder ? (
                          <input
                            type="text"
                            value={orderObj.prayer}
                            onChange={(e) => handleOrderChange(wk, 'prayer', e.target.value)}
                            className="text-right font-bold text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 w-40 bg-white"
                          />
                        ) : (
                          <span className="font-bold text-slate-900">{orderObj.prayer}</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 shrink-0">성경봉독</span>
                        {isEditingOrder ? (
                          <input
                            type="text"
                            value={orderObj.scripture}
                            onChange={(e) => handleOrderChange(wk, 'scripture', e.target.value)}
                            className="text-right font-bold text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 w-40 bg-white"
                          />
                        ) : (
                          <span className="font-bold text-slate-900">{orderObj.scripture}</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 shrink-0">말씀본문</span>
                        {isEditingOrder ? (
                          <input
                            type="text"
                            value={orderObj.passage}
                            onChange={(e) => handleOrderChange(wk, 'passage', e.target.value)}
                            className="text-right font-bold text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 w-40 bg-white"
                          />
                        ) : (
                          <span className={`font-bold ${isThis ? currentSeason.accentText : 'text-slate-700'}`}>
                            {orderObj.passage}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'photo' && (
            <div className="space-y-4">
              <button
                onClick={handleGoBack}
                aria-label="뒤로 가기"
                className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white/80">
                <h2 className="text-xl font-bold text-slate-900">청소년부 사진첩</h2>
                <p className="text-xs text-slate-500 mt-1">사진을 누르면 크게 보고 좌우로 넘겨볼 수 있습니다.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {publicData.photos.map((photo) => {
                  const count = Array.isArray(photo.urls) ? photo.urls.length : 1;
                  return (
                    <div
                      key={photo.id}
                      onClick={() => {
                        setSelectedPhoto(photo);
                        setSelectedPhotoIdx(0);
                      }}
                      className="cursor-pointer rounded-2xl overflow-hidden border border-white/80 bg-white/95 shadow-sm hover:shadow-md transition relative"
                    >
                      <img src={photo.url} alt={photo.title} className="w-full h-32 object-cover" />
                      {count > 1 && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-bold">
                          +{count}장
                        </span>
                      )}
                      <div className="p-2.5">
                        <div className="text-xs font-bold text-slate-800 truncate">{photo.title}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{photo.date}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'quiz' && (
            <div className="space-y-4">
              <button
                onClick={handleGoBack}
                aria-label="뒤로 가기"
                className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="p-4 rounded-2xl bg-slate-900 text-white">
                <div className="text-xs text-amber-300 font-semibold">{publicData.quiz.passage}</div>
                <h2 className="text-lg font-bold mt-0.5">{publicData.quiz.title}</h2>
              </div>

              <form onSubmit={handleQuizSubmit} className="space-y-4">
                <div className="p-4 rounded-2xl bg-white/90 border border-white/80">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    내 학년과 이름 (명단에 올라가요!)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="학년 이름"
                    value={quizStudentName}
                    onChange={(e) => setQuizStudentName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {publicData.quiz.questions.map((item, qIdx) => {
                  const isShort = item.type === 'short';

                  if (isShort) {
                    const userText = quizAnswers[qIdx] || '';
                    const isRight = quizSubmitted && checkShortAnswer(userText, item.textAnswer);
                    return (
                      <div key={qIdx} className="p-4 rounded-2xl bg-white/95 border border-white/80 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm font-bold text-slate-800">
                            Q{qIdx + 1}. {item.q}
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 shrink-0">
                            주관식
                          </span>
                        </div>
                        <input
                          type="text"
                          required
                          disabled={quizSubmitted}
                          placeholder="정답을 직접 입력해 주세요"
                          value={userText}
                          onChange={(e) => setQuizAnswers({ ...quizAnswers, [qIdx]: e.target.value })}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold focus:outline-none transition ${
                            quizSubmitted
                              ? isRight
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                : 'border-rose-400 bg-rose-50 text-rose-700'
                              : 'border-slate-300 bg-slate-50 text-slate-800 focus:border-indigo-500 focus:bg-white'
                          }`}
                        />
                        {quizSubmitted && (
                          <div className={`text-xs font-bold px-3 py-2 rounded-xl ${
                            isRight ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'
                          }`}>
                            {isRight
                              ? '⭕ 정답입니다!'
                              : `모범 정답: ${item.textAnswer}`}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div key={qIdx} className="p-4 rounded-2xl bg-white/95 border border-white/80 space-y-2.5">
                      <div className="text-sm font-bold text-slate-800">
                        Q{qIdx + 1}. {item.q}
                      </div>
                      <div className="space-y-2">
                        {(item.options || []).map((opt, oIdx) => {
                          const isSelected = quizAnswers[qIdx] === oIdx;
                          const isCorrect = item.answer === oIdx;
                          let btnStyle = "border-slate-200 bg-slate-50 text-slate-700";
                          if (quizSubmitted) {
                            if (isCorrect) btnStyle = "border-emerald-500 bg-emerald-50 text-emerald-800 font-bold";
                            else if (isSelected) btnStyle = "border-rose-400 bg-rose-50 text-rose-700";
                          } else if (isSelected) {
                            btnStyle = "border-emerald-600 bg-emerald-50 text-emerald-900 font-bold";
                          }

                          return (
                            <button
                              type="button"
                              key={oIdx}
                              onClick={() => {
                                if (quizSubmitted) return;
                                // 같은 보기를 다시 누르면 선택 해제
                                if (quizAnswers[qIdx] === oIdx) {
                                  const next = { ...quizAnswers };
                                  delete next[qIdx];
                                  setQuizAnswers(next);
                                } else {
                                  setQuizAnswers({ ...quizAnswers, [qIdx]: oIdx });
                                }
                              }}
                              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition ${btnStyle}`}
                            >
                              {oIdx + 1}. {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {!quizSubmitted ? (
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-2xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Send className="w-4 h-4" /> 정답 제출하고 명단 올리기
                  </button>
                ) : (
                  <div className="p-4 rounded-2xl bg-white/95 border border-emerald-200 text-center space-y-2">
                    <div className="text-sm font-bold text-emerald-800">
                      {quizStudentName} 친구, 말씀 복습 완료!
                    </div>
                    <p className="text-xs text-emerald-700">홈 화면 명예의 전당 전광판에 이름이 등록되었습니다.</p>
                    {quizStreak > 1 && (
                      <p className="text-xs font-bold text-amber-600">{quizStreak}주 연속 완료 중!</p>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('home')}
                      className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      홈 화면에서 내 이름 확인하기
                    </button>
                  </div>
                )}
              </form>
            </div>
          )}

          {activeTab === 'prayer' && (
            <div className="space-y-3">
              <button
                onClick={handleGoBack}
                aria-label="뒤로 가기"
                className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className={`p-4 rounded-2xl ${currentSeason.accentBg} text-white`}>
                <div className="text-[11px] text-white/80 font-semibold">익명으로 나누는</div>
                <h2 className="text-lg font-bold mt-0.5">함께 기도해요</h2>
                <p className="text-[11px] text-white/85 mt-1">이름은 보이지 않아요. 함께 기도해요 버튼으로 마음을 전해요.</p>
              </div>

              {(publicData.prayerRequests || []).filter((i) => i.kind !== 'message').length === 0 ? (
                <div className="p-6 rounded-2xl bg-white/90 border border-white/80 text-center text-sm text-slate-500">
                  아직 올라온 기도제목이 없어요.<br />첫 기도제목을 남겨 보세요.
                </div>
              ) : (
                (publicData.prayerRequests || []).filter((i) => i.kind !== 'message').map((item) => (
                  <div key={item.id} className="p-4 rounded-2xl bg-white/95 border border-white/80 shadow-2xs">
                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {item.text}

                    </p>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-[10px] text-slate-400">
                        익명 · {new Date(item.createdAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}
                      </span>
                      <div className="flex items-center gap-2">
                        {authRoles.admin && (
                          <button
                            onClick={() => handleDeletePrayer(item.id)}
                            className="text-[11px] text-rose-500 font-bold px-2 py-1"
                          >
                            삭제
                          </button>
                        )}
                        <button
                          onClick={() => handleTogglePray(item.id)}
                          className={`text-xs font-bold rounded-full px-3 py-1.5 border transition ${
                            prayedIds.includes(item.id)
                              ? 'bg-violet-600 text-white border-violet-600'
                              : 'bg-violet-50 text-violet-700 border-violet-200'
                          }`}
                        >
                          함께 기도해요 {item.prayCount || 0}
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}

              <div className="p-4 rounded-2xl bg-white/95 border border-white/80 shadow-2xs">
                <label className="block text-xs font-bold text-slate-700 mb-2">내 기도제목 남기기 (익명)</label>
                <textarea
                  value={prayerText}
                  onChange={(e) => setPrayerText(e.target.value.slice(0, 200))}
                  placeholder="기도제목을 적어 보세요. 이름은 보이지 않아요"
                  rows={3}
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-violet-400 resize-none"
                />
                <button
                  onClick={handleAddPrayer}
                  className="w-full mt-2 py-3 rounded-xl bg-violet-700 text-white text-sm font-bold hover:bg-violet-800 transition"
                >
                  익명으로 올리기
                </button>
              </div>
            </div>
          )}

          {activeTab === 'message' && (
            <div className="space-y-3">
              <button
                onClick={handleGoBack}
                aria-label="뒤로 가기"
                className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="p-4 rounded-2xl bg-sky-600 text-white">
                <div className="text-[11px] text-white/80 font-semibold">익명으로 남기는</div>
                <h2 className="text-lg font-bold mt-0.5">청소년부 한마디</h2>
                <p className="text-[11px] text-white/85 mt-1">이름은 보이지 않아요. 가볍게 한마디 남겨 보세요.</p>
              </div>

              {(publicData.prayerRequests || []).filter((i) => i.kind === 'message').length === 0 ? (
                <div className="p-6 rounded-2xl bg-white/90 border border-white/80 text-center text-sm text-slate-500">
                  아직 올라온 한마디가 없어요.<br />첫 한마디를 남겨 보세요.
                </div>
              ) : (
                (publicData.prayerRequests || []).filter((i) => i.kind === 'message').map((item) => (
                  <div key={item.id} className="p-4 rounded-2xl bg-white/95 border border-white/80 shadow-2xs">
                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">{item.text}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] text-slate-400">
                        익명 · {new Date(item.createdAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}
                      </span>
                      <div className="flex items-center gap-1">
                        {authRoles.admin && (
                          <button
                            onClick={() => handleDeletePrayer(item.id)}
                            className="text-[11px] text-rose-500 font-bold px-2 py-1"
                          >
                            삭제
                          </button>
                        )}
                        <button
                          onClick={() => handleTogglePray(item.id)}
                          aria-label="하트"
                          className={`flex items-center gap-1 text-sm font-bold px-2 py-1 transition active:scale-125 ${
                            prayedIds.includes(item.id) ? 'text-rose-500' : 'text-slate-300'
                          }`}
                        >
                          <span className="text-base leading-none">{prayedIds.includes(item.id) ? '♥' : '♡'}</span>
                          {(item.prayCount || 0) > 0 && <span className="text-[11px] text-slate-500">{item.prayCount}</span>}
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}

              <div className="p-4 rounded-2xl bg-white/95 border border-white/80 shadow-2xs">
                <label className="block text-xs font-bold text-slate-700 mb-2">청소년부 한마디 남기기 (익명)</label>
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value.slice(0, 100))}
                  placeholder="한마디 적어 보세요. 이름은 보이지 않아요"
                  rows={2}
                  className="w-full border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-sky-400 resize-none"
                />
                <button
                  onClick={handleAddMessage}
                  className="w-full mt-2 py-3 rounded-xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700 transition"
                >
                  익명으로 올리기
                </button>
              </div>
            </div>
          )}

          {activeTab === 'admin' && authRoles.admin && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={handleGoBack}
                  aria-label="뒤로 가기"
                  className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-emerald-700 bg-white/90 px-2.5 py-1 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> 보안 페이지
                  </span>
                  <button
                    onClick={async () => { await signOut(auth); setAuthRoles({ admin: false, praise: false, officer: false }); setActiveTab('home'); }}
                    className="text-[11px] font-bold text-slate-500 bg-white/90 px-2.5 py-1 rounded-full"
                  >
                    로그아웃
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 bg-white/85 backdrop-blur-md p-1 rounded-xl">
                {[
                  { id: 'attendance', label: '출석체크' },
                  { id: 'roster', label: '명단관리' },
                  { id: 'stats', label: '출석통계' },
                  { id: 'content', label: '콘텐츠관리' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { setAdminTab(t.id); setSelectedClassId(null); setEditingStudentId(null); }}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      adminTab === t.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {(adminTab === 'attendance' || adminTab === 'roster') && !selectedClassId && (
                <div className="space-y-3">
                  {adminTab === 'attendance' && (
                    <>
                      <div className="p-3 rounded-xl bg-white/95 border border-white flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">출석 기준일 선택</span>
                        <input
                          type="date"
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800"
                        />
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-900 text-white shadow-sm space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-emerald-300">
                            {selectedDate} 전체 출석 합계
                          </span>
                          <span className="text-xs font-bold bg-emerald-500/20 text-emerald-200 px-2.5 py-0.5 rounded-full">
                            총 출석 {dailyAttendanceSummary.totalAttended}명 / 재적 {dailyAttendanceSummary.totalStudents}명
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
                          <div className="bg-white/10 rounded-xl py-1.5">
                            <div className="text-[10px] text-slate-300">1부 출석</div>
                            <div className="text-sm font-bold text-emerald-400">{dailyAttendanceSummary.presentOnly}명</div>
                          </div>
                          <div className="bg-white/10 rounded-xl py-1.5">
                            <div className="text-[10px] text-slate-300">2부 예배</div>
                            <div className="text-sm font-bold text-sky-400">{dailyAttendanceSummary.secondOnly}명</div>
                          </div>
                          <div className="bg-white/10 rounded-xl py-1.5">
                            <div className="text-[10px] text-slate-300">결석</div>
                            <div className="text-sm font-bold text-rose-400">{dailyAttendanceSummary.absentCount}명</div>
                          </div>
                          <div className="bg-white/10 rounded-xl py-1.5">
                            <div className="text-[10px] text-slate-300">장결자</div>
                            <div className="text-sm font-bold text-amber-300">{dailyAttendanceSummary.longAbsentCount}명</div>
                          </div>
                        </div>
                      </div>

                    </>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    {CLASS_DISPLAY_ORDER.map((classId) => {
                      const cls = privateData.classes[classId];
                      if (!cls) return null;
                      const dayRec = privateData.attendanceRecords[selectedDate] || {};
                      const presentCnt = cls.students.filter((s) => {
                        const st = dayRec[s.id]?.status || getFixedStatus(s);
                        return st === 'present' || st === 'second';
                      }).length;

                      return (
                        <button
                          key={cls.id}
                          onClick={() => {
                            setSelectedClassId(cls.id);
                            setTeacherNameInput(cls.teacher);
                            setEditingTeacher(false);
                            setEditingStudentId(null);
                          }}
                          className="p-4 rounded-2xl bg-white/95 border border-white hover:border-emerald-500 text-center transition shadow-sm flex flex-col items-center justify-center gap-1"
                        >
                          <span className="text-lg font-bold text-slate-900">{cls.grade}</span>
                          <span className="text-xs font-semibold text-emerald-700">{cls.teacher}</span>
                          <span className="mt-1.5 text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {adminTab === 'attendance'
                              ? `출석 ${presentCnt} / 재적 ${cls.students.length}명`
                              : `재적 ${cls.students.length}명`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {adminTab === 'attendance' && (
                    <form onSubmit={handleAddNewFriend} className="p-3 rounded-2xl bg-sky-50 border-2 border-sky-300 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-sky-900 shrink-0">새친구가 왔어요</span>
                        <div className="flex gap-1">
                          {CLASS_DISPLAY_ORDER.map((classId) => (
                            <button
                              key={classId}
                              type="button"
                              onClick={() => setNewFriendClassId(classId)}
                              className={`px-2 py-1 rounded-full text-[11px] font-bold border transition ${
                                newFriendClassId === classId
                                  ? 'bg-sky-600 text-white border-sky-600'
                                  : 'bg-white text-slate-600 border-sky-200'
                              }`}
                            >
                              {privateData.classes[classId]?.grade || classId}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          required
                          placeholder="새친구 이름"
                          value={newFriendName}
                          onChange={(e) => setNewFriendName(e.target.value)}
                          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-sky-300 text-xs bg-white"
                        />
                        <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 shrink-0">
                          + 추가
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {adminTab === 'attendance' && selectedClassId && (
                <div className="space-y-3">
                  <button
                    onClick={() => setSelectedClassId(null)}
                    aria-label="전체 학년 목록으로"
                    className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="p-3.5 rounded-2xl bg-slate-800 text-white">
                    <div className="text-base font-bold">{privateData.classes[selectedClassId].grade} 출석부</div>
                    <div className="text-xs text-slate-300">{privateData.classes[selectedClassId].teacher} · {selectedDate}</div>
                  </div>

                  <div className="space-y-2.5">
                    {[...privateData.classes[selectedClassId].students].sort((a, b) => (!!a.isLongAbsent - !!b.isLongAbsent) || a.name.localeCompare(b.name, 'ko')).map((stu) => {
                      const rawRec = privateData.attendanceRecords[selectedDate]?.[stu.id];
                      const rec = rawRec?.status ? rawRec : { status: getFixedStatus(stu), reason: rawRec?.reason || '' };
                      return (
                        <div key={stu.id} className={`p-3.5 rounded-2xl space-y-2.5 shadow-2xs ${stu.isNew ? 'bg-sky-50 border-2 border-sky-300' : 'bg-white/95 border border-white'}`}>
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                              <div className="font-bold text-sm text-slate-900">{stu.name}
                                {getFixedStatus(stu) === 'long_absent' && <span className="ml-1.5 text-[10px] font-bold text-amber-700 bg-amber-100 rounded-full px-1.5 py-0.5 align-middle">장결</span>}
                                {stu.isNew && <span className="ml-1.5 text-[10px] font-bold text-sky-700 bg-sky-100 rounded-full px-1.5 py-0.5 align-middle">{newFriendLabel(stu)}</span>}
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                <span className="flex items-center gap-1"><Cake className="w-3 h-3 text-rose-400" /> {stu.birth}</span>
                                {stu.phone !== '-' ? (
                                  <a href={`tel:${stu.phone}`} className="flex items-center gap-1 text-sky-600 font-medium">
                                    <Phone className="w-3 h-3" /> {stu.phone}
                                  </a>
                                ) : (
                                  <span className="text-slate-400">번호 미등록</span>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-4 gap-1">
                              <button
                                onClick={() => setStudentAttendance(stu.id, 'present')}
                                className={`py-1.5 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border transition ${
                                  rec.status === 'present'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3 shrink-0" /> 출석
                              </button>
                              <button
                                onClick={() => setStudentAttendance(stu.id, 'second')}
                                className={`py-1.5 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border transition ${
                                  rec.status === 'second'
                                    ? 'bg-sky-600 text-white border-sky-600'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                              >
                                <Clock className="w-3 h-3 shrink-0" /> 2부예배
                              </button>
                              <button
                                onClick={() => setStudentAttendance(stu.id, 'absent')}
                                className={`py-1.5 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border transition ${
                                  rec.status === 'absent'
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                              >
                                <XCircle className="w-3 h-3 shrink-0" /> 결석
                              </button>
                              <button
                                onClick={() => setStudentAttendance(stu.id, 'long_absent')}
                                className={`py-1.5 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border transition ${
                                  rec.status === 'long_absent'
                                    ? 'bg-amber-600 text-white border-amber-600'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                              >
                                장결자
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            placeholder="특이사항 · 기도제목 · 결석사유 (예: 시험 앞두고 많이 힘들어함)"
                            value={rec.reason || ''}
                            onChange={(e) => setStudentNote(stu.id, e.target.value)}
                            className={`w-full px-3 py-2 rounded-xl border text-xs text-slate-800 focus:outline-none transition ${
                              rec.status === 'absent' || rec.status === 'long_absent'
                                ? 'bg-rose-50/70 border-rose-200 focus:border-rose-400'
                                : 'bg-slate-50/80 border-slate-200 focus:border-emerald-400'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>

                </div>
              )}

              {adminTab === 'roster' && selectedClassId && (
                <div className="space-y-4">
                  <button
                    onClick={() => { setSelectedClassId(null); setEditingStudentId(null); }}
                    aria-label="전체 학년 목록으로"
                    className="w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow-2xs hover:bg-white transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="p-4 rounded-2xl bg-white/95 border border-white">
                    <div className="text-xs font-bold text-slate-500 mb-1.5">
                      {privateData.classes[selectedClassId].grade} 담당 선생님 성함
                    </div>
                    {!editingTeacher ? (
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900">{privateData.classes[selectedClassId].teacher}</span>
                        <button
                          onClick={() => setEditingTeacher(true)}
                          className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 font-semibold flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> 수정
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={teacherNameInput}
                          onChange={(e) => setTeacherNameInput(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <button onClick={handleSaveTeacher} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">
                          저장
                        </button>
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleAddStudent} className="p-4 rounded-2xl bg-white/95 border border-emerald-200 space-y-2.5">
                    <div className="text-xs font-bold text-emerald-900 flex items-center gap-1">
                      <UserPlus className="w-3.5 h-3.5" /> {privateData.classes[selectedClassId].grade} 새 학생 등록
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="이름"
                        value={newStudent.name}
                        onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                        className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="생일(5.12)"
                        value={newStudent.birth}
                        onChange={(e) => setNewStudent({ ...newStudent, birth: e.target.value })}
                        className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="010-0000-0000"
                        value={newStudent.phone}
                        onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
                        className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input type="text" placeholder="학교" value={newStudent.school}
                        onChange={(e) => setNewStudent({ ...newStudent, school: e.target.value })}
                        className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
                      <input type="text" placeholder="부모님 성함" value={newStudent.parentName}
                        onChange={(e) => setNewStudent({ ...newStudent, parentName: e.target.value })}
                        className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
                      <input type="text" placeholder="부모님 연락처" value={newStudent.parentPhone}
                        onChange={(e) => setNewStudent({ ...newStudent, parentPhone: e.target.value })}
                        className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white" />
                    </div>
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                      + 명단에 학생 추가하기
                    </button>
                  </form>

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-700">등록된 학생 ({privateData.classes[selectedClassId].students.length}명)</div>
                    {privateData.classes[selectedClassId].students.map((stu) => {
                      const isEditing = editingStudentId === stu.id;
                      return (
                        <div key={stu.id} className="p-3 rounded-xl bg-white/95 border border-white">
                          {isEditing ? (
                            <div className="space-y-2">
                              <div className="grid grid-cols-3 gap-1.5">
                                <input
                                  type="text"
                                  value={editStudentForm.name}
                                  onChange={(e) => setEditStudentForm({ ...editStudentForm, name: e.target.value })}
                                  placeholder="이름"
                                  className="px-2.5 py-1.5 rounded-lg border border-emerald-400 text-xs font-bold bg-white"
                                />
                                <input
                                  type="text"
                                  value={editStudentForm.birth}
                                  onChange={(e) => setEditStudentForm({ ...editStudentForm, birth: e.target.value })}
                                  placeholder="생일(5.12)"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                                />
                                <input
                                  type="text"
                                  value={editStudentForm.phone}
                                  onChange={(e) => setEditStudentForm({ ...editStudentForm, phone: e.target.value })}
                                  placeholder="연락처"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                                />
                              </div>
                              <div className="grid grid-cols-3 gap-1.5">
                                <input type="text" value={editStudentForm.school}
                                  onChange={(e) => setEditStudentForm({ ...editStudentForm, school: e.target.value })}
                                  placeholder="학교"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                                <input type="text" value={editStudentForm.parentName}
                                  onChange={(e) => setEditStudentForm({ ...editStudentForm, parentName: e.target.value })}
                                  placeholder="부모님 성함"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                                <input type="text" value={editStudentForm.parentPhone}
                                  onChange={(e) => setEditStudentForm({ ...editStudentForm, parentPhone: e.target.value })}
                                  placeholder="부모님 연락처"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                              </div>
                              <label className="flex items-center gap-2 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 cursor-pointer">
                                <input type="checkbox" checked={editStudentForm.fixedStatus === 'long_absent'}
                                  onChange={(e) => setEditStudentForm({ ...editStudentForm, fixedStatus: e.target.checked ? 'long_absent' : '' })}
                                  className="w-4 h-4 accent-amber-600" />
                                장결자로 고정 (매주 장결로 표시, 출석한 주만 출석 체크)
                              </label>
                              <label className="flex items-center gap-2 text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-2 cursor-pointer">
                                <input type="checkbox" checked={editStudentForm.fixedStatus === 'second'}
                                  onChange={(e) => setEditStudentForm({ ...editStudentForm, fixedStatus: e.target.checked ? 'second' : '' })}
                                  className="w-4 h-4 accent-sky-600" />
                                2부예배로 고정 (매주 2부예배로 표시, 다른 주는 버튼으로 변경)
                              </label>
                              <label className="flex items-center gap-2 text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-2 cursor-pointer">
                                <input type="checkbox" checked={!!editStudentForm.isNew}
                                  onChange={(e) => setEditStudentForm({ ...editStudentForm, isNew: e.target.checked })}
                                  className="w-4 h-4 accent-sky-600" />
                                새친구 (정착하면 체크를 풀어주세요)
                              </label>
                              {!!editStudentForm.isNew && (
                                <label className="flex items-center gap-2 text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-2">
                                  새친구 주차 보정 (기록에 없는 지난 출석 수)
                                  <input type="number" min="0" value={editStudentForm.newFriendWeekBase ?? 0}
                                    onChange={(e) => setEditStudentForm({ ...editStudentForm, newFriendWeekBase: e.target.value })}
                                    className="w-16 px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white" />
                                </label>
                              )}
                              <div className="flex justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingStudentId(null)}
                                  className="px-3 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold"
                                >
                                  취소
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditedStudent(stu.id)}
                                  className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
                                >
                                  <Check className="w-3 h-3" /> 저장
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="text-sm font-bold text-slate-800">{stu.name}
                                  {getFixedStatus(stu) === 'long_absent' && (
                                    <span className="ml-1.5 text-[10px] font-bold text-amber-700 bg-amber-100 rounded-full px-1.5 py-0.5 align-middle">장결</span>
                                  )}
                                  {stu.isNew && (
                                    <span className="ml-1.5 text-[10px] font-bold text-sky-700 bg-sky-100 rounded-full px-1.5 py-0.5 align-middle">{newFriendLabel(stu)}</span>
                                  )}
                                  {stu.school && stu.school !== '-' && (
                                    <span className="ml-1.5 text-[10px] font-bold text-emerald-700 bg-emerald-100 rounded-full px-1.5 py-0.5 align-middle">{stu.school}</span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500">생일: {stu.birth} · {stu.phone}</div>
                                {((stu.parentName && stu.parentName !== '-') || (stu.parentPhone && stu.parentPhone !== '-')) && (
                                  <div className="text-[11px] text-slate-500">부모님: {stu.parentName} · {stu.parentPhone}</div>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEditingStudent(stu)}
                                  className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                                  title="학생 정보 수정"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStudent(stu.id)}
                                  className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                                  title="학생 삭제"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {adminTab === 'stats' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-4 rounded-2xl bg-emerald-600 text-white">
                      <div className="text-xs text-emerald-100">전체 재적 인원</div>
                      <div className="text-2xl font-bold mt-1">{statsSummary.totalCount}명</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-800 text-white">
                      <div className="text-xs text-slate-300">이번 달 평균 출석률</div>
                      <div className="text-2xl font-bold mt-1">{statsSummary.thisMonthRate}%</div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/95 border border-white space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-600" /> 학년별 출석 현황
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {statsSummary.hasThisMonthData ? '이번 달 평균 기준' : '전체 기록 평균 기준'}
                      </span>
                    </div>

                    <div className="space-y-3 pt-1">
                      {statsSummary.classStats.map((cls) => (
                        <div key={cls.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-800">{cls.grade}</span>
                              <span className="text-[11px] text-slate-400">({cls.teacher})</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-medium text-slate-500">
                                {cls.avgPresent}/{cls.total}명
                              </span>
                              <span className="font-bold text-emerald-700 w-9 text-right">
                                {cls.rate}%
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${Math.min(cls.rate, 100)}%` }}
                              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-500">전체 재적 인원</span>
                      <span className="font-bold text-slate-800">총 {statsSummary.totalCount}명</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/95 border border-white space-y-3">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <BarChart3 className="w-4 h-4 text-emerald-600" /> 올해 월별 평균 출석률 (%)
                    </span>
                    <div className="grid grid-cols-6 gap-2 pt-2">
                      {statsSummary.monthlyRates.map((m, idx) => (
                        <div key={idx} className="flex flex-col items-center gap-1">
                          <span className="text-[10px] font-bold text-slate-500">{m.rate}%</span>
                          <div className="w-full h-20 bg-slate-100 rounded-lg flex items-end overflow-hidden">
                            <div style={{ height: `${Math.max(m.rate, 6)}%` }} className={`w-full rounded-t-md ${m.rate > 0 ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                          </div>
                          <span className="text-[10px] text-slate-600 font-medium">{m.month}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/95 border border-rose-200 space-y-2">
                    <div className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" /> 연속 결석 관심·심방 대상자
                    </div>
                    {statsSummary.consecutiveAbsentees.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {statsSummary.consecutiveAbsentees.map((stu) => (
                          <span key={stu.id} className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                            {stu.grade} {stu.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-600">현재 2주 이상 연속 결석 중인 학생이 없습니다.</p>
                    )}
                  </div>

                  <button onClick={downloadCSV} className="w-full py-3.5 rounded-2xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-slate-800 shadow-sm">
                    <Download className="w-4 h-4" /> 출석 통계 엑셀(CSV) 다운로드 (특이사항·출석률 포함)
                  </button>
                </div>
              )}

              {adminTab === 'content' && (
                <div className="space-y-4">
                  <form onSubmit={handleSaveNotice} className="p-4 rounded-2xl bg-white/95 border border-amber-200 space-y-3 shadow-2xs">
                    <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Megaphone className="w-4 h-4 text-amber-500" /> 홈 화면 한 줄 공지사항 관리
                    </div>

                    <div className="flex flex-wrap items-center gap-4 bg-amber-50/70 px-3 py-2 rounded-xl border border-amber-100">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={noticeActiveInput}
                          onChange={(e) => setNoticeActiveInput(e.target.checked)}
                          className="rounded accent-amber-500"
                        />
                        <span>홈에 표시</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-rose-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={noticeImportantInput}
                          onChange={(e) => setNoticeImportantInput(e.target.checked)}
                          className="rounded accent-rose-600"
                        />
                        <span>중요 공지 (진입 시 큰 팝업으로 띄우기)</span>
                      </label>
                    </div>

                    <input
                      type="text"
                      required
                      placeholder="한 줄 공지 제목 (예: 이번 주일 예배 및 소그룹 안내)"
                      value={noticeTitleInput}
                      onChange={(e) => setNoticeTitleInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                    />
                    <textarea
                      rows={4}
                      placeholder="공지 클릭 또는 중요 팝업에 표시될 상세 내용을 입력하세요."
                      value={noticeContentInput}
                      onChange={(e) => setNoticeContentInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs leading-relaxed"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600"
                    >
                      공지사항 저장하기
                    </button>
                  </form>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                        <Gift className="w-4 h-4 text-amber-600" /> 깜짝 간식 당첨 이벤트
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        luckyEv.active && luckyRemaining > 0
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-300 text-slate-700'
                      }`}>
                        {luckyEv.active && luckyRemaining > 0 ? `진행 중 (남은 수량 ${luckyRemaining}명)` : '종료/대기'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="block text-[11px] font-bold text-amber-900 mb-1">당첨 간식 이름</label>
                        <input
                          type="text"
                          value={eventPrizeInput}
                          onChange={(e) => setEventPrizeInput(e.target.value)}
                          placeholder="예: 빙그레 바나나우유 "
                          className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-bold"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-amber-900 mb-1">총 당첨 인원 (명)</label>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={eventMaxInput}
                            onChange={(e) => setEventMaxInput(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-amber-900 mb-1">접속 당첨 확률 (%)</label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={eventChanceInput}
                            onChange={(e) => setEventChanceInput(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs font-bold"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveLuckyEvent(true)}
                        className="py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600"
                      >
                        이벤트 켜기 / 설정저장
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveLuckyEvent(false)}
                        className="py-2.5 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100/50"
                      >
                        이벤트 끄기
                      </button>
                    </div>

                    <div className="pt-2 border-t border-amber-200/80 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-950">
                          당첨자 명단 ({luckyWinners.length}/{luckyEv.maxWinners || 0}명)
                        </span>
                        <button
                          type="button"
                          onClick={handleResetLuckyWinners}
                          className="text-[10px] font-bold text-rose-600 underline"
                        >
                          명단 초기화 & 재시작
                        </button>
                      </div>
                      {luckyWinners.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {luckyWinners.map((w, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-xs font-bold text-slate-800">
                              {w.name} <span className="text-[10px] text-slate-400">({w.time})</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-amber-800/80">아직 당첨된 학생이 없습니다.</p>
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/95 border border-white space-y-2">
                    <div className="text-xs font-bold text-slate-700">빠른 콘텐츠 편집 바로가기</div>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => { setIsEditingPraise(true); setActiveTab('praise'); }}
                        className="py-2.5 px-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700"
                      >
                        찬양 수정 →
                      </button>
                      <button
                        onClick={() => { setIsEditingOrder(true); setActiveTab('order'); }}
                        className="py-2.5 px-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-700"
                      >
                        기도/봉독 →
                      </button>
                      <button
                        onClick={() => { setIsEditingCalendar(true); setActiveTab('calendar'); }}
                        className="py-2.5 px-2 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-700"
                      >
                        이번 달 일정 →
                      </button>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                    <div className="text-sm font-bold text-slate-900">현재 퀴즈 정답만 수정</div>
                    <p className="text-[11px] text-slate-500">완료자 명단은 그대로 두고 정답만 바꿉니다. 주관식은 띄어쓰기 없이 써도 정답으로 처리돼요.</p>
                    {publicData.quiz.questions.map((q, qIdx) => (
                      <div key={qIdx} className="space-y-1.5">
                        <div className="text-xs font-bold text-slate-700">Q{qIdx + 1}. {q.q}</div>
                        {q.type === 'short' ? (
                          <input
                            type="text"
                            value={editAnswers?.[qIdx] ?? q.textAnswer}
                            onChange={(e) => setEditAnswers({ ...(editAnswers || {}), [qIdx]: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                        ) : (
                          <select
                            value={editAnswers?.[qIdx] ?? q.answer}
                            onChange={(e) => setEditAnswers({ ...(editAnswers || {}), [qIdx]: Number(e.target.value) })}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                          >
                            {q.options.map((opt, oIdx) => (
                              <option key={oIdx} value={oIdx}>{oIdx + 1}번. {opt}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleSaveEditedAnswers}
                      className="w-full py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600"
                    >
                      정답만 저장 (완료자 유지)
                    </button>
                  </div>

                  <form onSubmit={handlePublishNewQuiz} className="p-4 rounded-2xl bg-white/95 border border-white space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-amber-500" /> 새 주간 설교 퀴즈 출제
                      </div>
                      <button
                        type="button"
                        onClick={handleAddDraftQuestion}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-[11px] font-bold hover:bg-amber-200"
                      >
                        <Plus className="w-3.5 h-3.5" /> 문제 추가하기
                      </button>
                    </div>

                    <input
                      type="text"
                      required
                      placeholder="퀴즈 제목 (예: 11월 4주 설교 복습 퀴즈)"
                      value={newQuizTitle}
                      onChange={(e) => setNewQuizTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="성경 본문 (예: 창세기 1:26-31)"
                      value={newQuizPassage}
                      onChange={(e) => setNewQuizPassage(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />

                    <div className="space-y-3">
                      {draftQuestions.map((dq, qIdx) => (
                        <div key={qIdx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-700">문제 {qIdx + 1}</span>
                            <div className="flex items-center gap-1.5">
                              <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[10px] font-bold">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateDraftQuestion(qIdx, 'type', 'choice')}
                                  className={`px-2 py-0.5 rounded-md transition ${
                                    dq.type === 'choice' ? 'bg-slate-900 text-white' : 'text-slate-500'
                                  }`}
                                >
                                  객관식
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateDraftQuestion(qIdx, 'type', 'short')}
                                  className={`px-2 py-0.5 rounded-md transition ${
                                    dq.type === 'short' ? 'bg-indigo-600 text-white' : 'text-slate-500'
                                  }`}
                                >
                                  주관식
                                </button>
                              </div>

                              {draftQuestions.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDraftQuestion(qIdx)}
                                  className="text-[11px] font-bold text-rose-500 hover:underline ml-1"
                                >
                                  삭제
                                </button>
                              )}
                            </div>
                          </div>

                          <input
                            type="text"
                            required
                            placeholder={`Q${qIdx + 1}. 질문 내용을 입력하세요`}
                            value={dq.q}
                            onChange={(e) => handleUpdateDraftQuestion(qIdx, 'q', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                          />

                          {dq.type === 'short' ? (
                            <div className="space-y-1">
                              <input
                                type="text"
                                required
                                placeholder="주관식 정답 입력 (복수 정답은 쉼표로 구분: 예) 성령님, 성령)"
                                value={dq.textAnswer}
                                onChange={(e) => handleUpdateDraftQuestion(qIdx, 'textAnswer', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-indigo-300 bg-indigo-50/40 text-xs font-bold"
                              />
                              <p className="text-[10px] text-slate-500">
                                띄어쓰기는 자동으로 무시되며, 쉼표(,)로 여러 정답을 등록할 수 있습니다.
                              </p>
                            </div>
                          ) : (
                            <>
                              <div className="grid grid-cols-2 gap-1.5">
                                {dq.options.map((opt, optIdx) => (
                                  <input
                                    key={optIdx}
                                    type="text"
                                    required
                                    placeholder={`보기 ${optIdx + 1}`}
                                    value={opt}
                                    onChange={(e) => handleUpdateDraftOption(qIdx, optIdx, e.target.value)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                                  />
                                ))}
                              </div>
                              <div className="flex items-center justify-between text-xs pt-0.5">
                                <span className="font-bold text-slate-600">정답 번호:</span>
                                <select
                                  value={dq.answer}
                                  onChange={(e) => handleUpdateDraftQuestion(qIdx, 'answer', Number(e.target.value))}
                                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-bold"
                                >
                                  <option value={0}>1번 보기</option>
                                  <option value={1}>2번 보기</option>
                                  <option value={2}>3번 보기</option>
                                  <option value={3}>4번 보기</option>
                                </select>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>

                    <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800">
                      새 퀴즈 발행 ({draftQuestions.length}문제 · 완료자 초기화)
                    </button>
                  </form>

                  <div className="p-4 rounded-2xl bg-white/95 border border-white space-y-2.5">
                    <div className="text-xs font-bold text-slate-800">방문 통계</div>
                    {(() => {
                      const stats = publicData.typingData?.visitStats || {};
                      const days = Array.from({ length: 7 }, (_, i) => {
                        const d = new Date(Date.now() - (6 - i) * 86400000);
                        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                        return { key, label: `${d.getMonth() + 1}/${d.getDate()}`, count: stats[key] || 0 };
                      });
                      const max = Math.max(1, ...days.map((d) => d.count));
                      const total30 = Object.entries(stats)
                        .filter(([d]) => d >= new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10))
                        .reduce((sum, [, c]) => sum + c, 0);
                      return (
                        <>
                          <div className="flex items-end gap-1.5 h-20">
                            {days.map((d) => (
                              <div key={d.key} className="flex-1 flex flex-col items-center gap-1">
                                <span className="text-[10px] font-bold text-slate-600">{d.count}</span>
                                <div className="w-full rounded-t-md bg-emerald-500" style={{ height: `${Math.max(4, (d.count / max) * 48)}px` }} />
                                <span className="text-[10px] text-slate-400">{d.label}</span>
                              </div>
                            ))}
                          </div>
                          <div className="text-[11px] text-slate-500">최근 30일 누적 {total30}회 방문</div>
                        </>
                      );
                    })()}
                  </div>

                  <div className="p-4 rounded-2xl bg-white/95 border border-white space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">미니게임 순위 리셋</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm("면류관, 성령의 비둘기, 바벨탑, 블록핏, 말씀 타자 순위를 모두 초기화할까요?")) {
                            syncPublicData({
                              gameRanking: [],
                              doveRanking: [],
                              babelRanking: [],
                              blockRanking: [],
                              typingRanking: []
                            });
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-700 text-xs font-bold hover:bg-rose-200"
                      >
                        전체 리셋
                      </button>
                    </div>
                    {[
                      { label: '👑 면류관 만들기', field: 'gameRanking' },
                      { label: '🕊️ 성령의 비둘기', field: 'doveRanking' },
                      { label: '🗼 바벨탑 쌓기', field: 'babelRanking' },
                      { label: '🧩 블록핏', field: 'blockRanking' },
                      { label: '⌨️ 말씀 타자', field: 'typingRanking' },
                      { label: '🏃 푯대를 향해', field: 'raceRanking' }
                    ].map((game) => (
                      <div key={game.field} className="flex items-center justify-between py-1">
                        <span className="text-xs font-bold text-slate-700">{game.label}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`${game.label} 순위를 초기화할까요?`)) {
                              if (game.field === 'raceRanking') {
                                syncPublicData({ typingData: { ...publicData.typingData, raceRanking: [] } });
                              } else {
                                syncPublicData({ [game.field]: [] });
                              }
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
                        >
                          순위 리셋
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        <footer className="bg-white/80 backdrop-blur-md border-t border-slate-200/60 px-4 py-5 text-center space-y-3.5">
          <div className="flex items-center justify-center gap-4">
            <a
              href={CHURCH_LINKS.homepage}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="온양장로교회 홈페이지"
              className="w-12 h-12 rounded-full bg-white border border-slate-200/80 shadow-sm flex items-center justify-center text-emerald-600 hover:scale-105 transition"
            >
              <Globe className="w-6 h-6" />
            </a>
            <a
              href={CHURCH_LINKS.youtube}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="온양장로교회 유튜브"
              className="w-12 h-12 rounded-full bg-white border border-slate-200/80 shadow-sm flex items-center justify-center text-rose-600 hover:scale-105 transition"
            >
              <Youtube className="w-6 h-6" />
            </a>
            <a
              href={CHURCH_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="온양장로교회 청소년부 인스타그램"
              className="w-12 h-12 rounded-full bg-white border border-slate-200/80 shadow-sm flex items-center justify-center text-pink-600 hover:scale-105 transition"
            >
              <Instagram className="w-6 h-6" />
            </a>
            <button
              type="button"
              onClick={handleBellButtonClick}
              aria-label="알림 설정"
              className={`w-12 h-12 rounded-full border shadow-sm flex items-center justify-center hover:scale-105 transition ${
                pushEnabled
                  ? 'bg-amber-50 border-amber-300 text-amber-600'
                  : 'bg-white border-slate-200/80 text-slate-600'
              }`}
            >
              <Bell className="w-6 h-6" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <span>한국기독교장로회 온양장로교회 청소년부</span>
            <button
              onClick={() => (authRoles.admin ? setActiveTab('admin') : setPinModalRole('admin'))}
              title="교사·교역자 전용 페이지"
              className="p-1 text-rose-400 hover:text-rose-600 transition"
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
            </button>
          </div>
        </footer>

        {showVerseCard && (
          <FullscreenVerseCard
            verseObj={todayVerse}
            onClose={() => setShowVerseCard(false)}
            onHideToday={hideVerseForToday}
          />
        )}

        {showNoticePopup && (
          <div
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={handleCloseNoticePopup}
          >
            <div
              className={`w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4 ${
                noticeData.isImportantPopup ? 'border-2 border-rose-400' : 'border border-slate-100'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  noticeData.isImportantPopup
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  <Megaphone className="w-3.5 h-3.5" />
                  {noticeData.isImportantPopup ? '중요 공지사항' : '청소년부 공지사항'}
                </span>
                <button
                  type="button"
                  onClick={handleCloseNoticePopup}
                  className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h3 className="text-lg font-bold text-slate-900 leading-snug">
                {noticeData.title}
              </h3>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-700 leading-relaxed whitespace-pre-line break-keep max-h-64 overflow-y-auto">
                {noticeData.content || '등록된 상세 내용이 없습니다.'}
              </div>

              <button
                type="button"
                onClick={handleCloseNoticePopup}
                className={`w-full py-3 rounded-xl text-white text-xs font-bold transition ${
                  noticeData.isImportantPopup
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-slate-900 hover:bg-slate-800'
                }`}
              >
                확인
              </button>
            </div>
          </div>
        )}

        {showWelcomeBellPopup && (
          <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-white rounded-3xl p-6 shadow-2xl space-y-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                <Bell className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-900">
                하단의 종모양을 눌러 알림을 켜주세요
              </p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleRegisterPush}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition"
                >
                  알림 켜기
                </button>
                <button
                  type="button"
                  onClick={dismissWelcomeBellToday}
                  className="w-full py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        )}

        {showAlreadyOnPopup && (
          <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-white rounded-3xl p-6 shadow-2xl space-y-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                <Bell className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-900">
                이미 알림이 켜져 있습니다
              </p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowAlreadyOnPopup(false)}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold transition"
                >
                  확인
                </button>
                <button
                  type="button"
                  onClick={handleTurnOffPush}
                  className="w-full py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
                >
                  알림 끄기
                </button>
              </div>
            </div>
          </div>
        )}

        {showLuckyWinPopup && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-gradient-to-b from-amber-50 to-white rounded-3xl p-6 shadow-2xl border-2 border-amber-300 space-y-4 text-center relative">
              <button
                onClick={() => setShowLuckyWinPopup(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-amber-100 text-amber-700"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-14 h-14 rounded-2xl bg-amber-400 text-white flex items-center justify-center mx-auto shadow-md text-3xl">
              </div>

              <div>
                <span className="inline-block px-3 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-bold mb-1.5">
                  SURPRISE EVENT!
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">축하합니다! 깜짝 당첨 </h3>
                <p className="text-base font-bold text-amber-700 mt-1">{luckyEv.prizeName}</p>
              </div>

              {!luckyClaimed ? (
                <form onSubmit={handleClaimLuckyPrize} className="space-y-2.5">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    목사님이 기프티콘을 보내드릴 수 있도록<br />
                    <b>학년과 이름</b>을 지금 바로 입력해 주세요!
                  </p>
                  <input
                    type="text"
                    required
                    placeholder="학년 이름"
                    value={luckyWinnerInput}
                    onChange={(e) => setLuckyWinnerInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 text-sm text-center font-bold bg-white focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 shadow-sm"
                  >
                    당첨 명단에 이름 등록하기!
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                    {luckyWinnerInput} 친구 당첨 등록 완료!<br />
                    목사님 확인 후 간식을 보내드릴게요!
                  </div>
                  <button
                    onClick={() => setShowLuckyWinPopup(false)}
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                  >
                    확인
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {pinModalRole && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form onSubmit={handlePinSubmit} className="w-full max-w-xs bg-white rounded-3xl p-6 shadow-2xl space-y-4 text-center">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {pinModalRole === 'admin' && '교사·교역자 전용 인증'}
                  {pinModalRole === 'praise' && '찬양팀 학생 전용 인증'}
                  {(pinModalRole === 'officer' || pinModalRole === 'season') && '교역자·임원 전용 인증'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">{pinModalRole === 'admin' ? '교사 공용 계정 비밀번호를 입력하세요. 한 번 로그인하면 이 기기에서는 유지됩니다.' : '담당 비밀번호 4자리를 입력하세요.'}</p>
              </div>
              <input
                type="password"
                maxLength={pinModalRole === 'admin' ? undefined : 4}
                inputMode={pinModalRole === 'admin' ? 'text' : 'numeric'}
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder={pinModalRole === 'admin' ? '' : '••••'}
                className={pinModalRole === 'admin' ? 'w-full px-3.5 text-base py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-500' : 'w-full text-center tracking-[0.5em] text-lg font-bold py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-500'}
              />
              {pinError && <p className="text-xs text-rose-600 font-semibold">비밀번호가 일치하지 않습니다.</p>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setPinModalRole(null); setPinInput(''); setPinError(false); }}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  확인
                </button>
              </div>
            </form>
          </div>
        )}

        {selectedPhoto && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setSelectedPhoto(null)}>
            <div className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="relative bg-slate-900 flex items-center justify-center">
                <img
                  src={selectedPhotoImages[selectedPhotoIdx] || selectedPhoto.url}
                  alt={selectedPhoto.title}
                  className="w-full max-h-80 object-contain select-none"
                />

                {selectedPhotoImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPhotoIdx((prev) => (prev - 1 + selectedPhotoImages.length) % selectedPhotoImages.length)
                      }
                      className="absolute left-2.5 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPhotoIdx((prev) => (prev + 1) % selectedPhotoImages.length)
                      }
                      className="absolute right-2.5 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <span className="absolute bottom-2.5 px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[11px] font-bold">
                      {selectedPhotoIdx + 1} / {selectedPhotoImages.length}
                    </span>
                  </>
                )}
              </div>

              <div className="p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900">{selectedPhoto.title}</h3>
                  <span className="text-[11px] text-slate-400">{selectedPhoto.date}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{selectedPhoto.desc}</p>
                <button
                  onClick={() => setSelectedPhoto(null)}
                  className="mt-2 w-full py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
