import { LANG_META } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

export const convState = {
  lang: null,
  scenarioId: null,
  stepIdx: 0,
  messages: [], // { role: 'bot'|'user', text, roman, pt, score, target }
  isListening: false,
  lastError: '',
  completed: false
};

export const CONVERSATION_SCENARIOS = {
  en: [
    {
      id: 'en-cafe',
      title: 'Pedindo em uma Cafeteria',
      level: 'A1',
      icon: 'local_cafe',
      partner: 'Barista (Emma)',
      steps: [
        { bot: 'Hi there! Welcome to Morning Roast. What can I get for you today?', pt: 'Olá! Bem-vindo à Morning Roast. O que posso preparar para você hoje?', hint: 'Hi! Could I get a medium iced latte, please?', hintPt: 'Oi! Eu poderia pedir um café com leite gelado médio, por favor?' },
        { bot: 'Sure! Would you like anything to eat with that?', pt: 'Claro! Gostaria de comer algo para acompanhar?', hint: 'Yes, a blueberry muffin would be great.', hintPt: 'Sim, um muffin de mirtilo seria ótimo.' },
        { bot: 'Anything else? It will be $8.50 in total.', pt: 'Mais alguma coisa? Fica em $8,50 no total.', hint: 'No, that is all. Can I pay by card?', hintPt: 'Não, é só isso. Posso pagar no cartão?' },
        { bot: 'Of course! Just tap your card right here. Have a wonderful day!', pt: 'Claro! É só aproximar o cartão aqui. Tenha um ótimo dia!', hint: 'Thank you so much! Have a great day too.', hintPt: 'Muito obrigado! Tenha um ótimo dia também.' }
      ]
    },
    {
      id: 'en-airport',
      title: 'Check-in no Aeroporto',
      level: 'A2',
      icon: 'flight_takeoff',
      partner: 'Atendente (Mark)',
      steps: [
        { bot: 'Good morning! May I see your passport and booking confirmation?', pt: 'Bom dia! Posso ver seu passaporte e confirmação da reserva?', hint: 'Sure, here is my passport.', hintPt: 'Claro, aqui está meu passaporte.' },
        { bot: 'Thank you. Are you checking any bags today?', pt: 'Obrigado. Você vai despachar alguma bagagem hoje?', hint: 'Yes, just one suitcase.', hintPt: 'Sim, apenas uma mala.' },
        { bot: 'Would you prefer a window seat or an aisle seat?', pt: 'Você prefere assento na janela ou no corredor?', hint: 'I would like a window seat, please.', hintPt: 'Eu gostaria de um assento na janela, por favor.' },
        { bot: 'All set! Boarding starts at Gate 12 in forty minutes.', pt: 'Tudo pronto! O embarque começa no Portão 12 em quarenta minutos.', hint: 'Thanks! Which way is security?', hintPt: 'Obrigado! Por onde fica a segurança?' }
      ]
    },
    {
      id: 'en-intro',
      title: 'Apresentação e Amizade',
      level: 'A1',
      icon: 'handshake',
      partner: 'Colega (Sam)',
      steps: [
        { bot: "Hey! I don't think we've met yet. I'm Sam. What's your name?", pt: 'Oi! Acho que ainda não nos conhecemos. Sou o Sam. Qual o seu nome?', hint: 'Nice to meet you, Sam! I am studying English.', hintPt: 'Prazer em conhecer você, Sam! Estou estudando inglês.' },
        { bot: 'Awesome! Where are you from originally?', pt: 'Que legal! De onde você é originalmente?', hint: 'I am from Brazil, and I live there.', hintPt: 'Eu sou do Brasil e moro lá.' },
        { bot: 'Oh, cool! What do you like to do in your free time?', pt: 'Que bacana! O que você gosta de fazer no tempo livre?', hint: 'I love learning languages, music, and traveling.', hintPt: 'Adoro aprender idiomas, música e viajar.' },
        { bot: "That's great! Let's keep in touch and practice together.", pt: 'Que ótimo! Vamos manter contato e praticar juntos.', hint: 'Sounds good! It was great talking to you.', hintPt: 'Parece ótimo! Foi muito bom conversar com você.' }
      ]
    },
    {
      id: 'en-work',
      title: 'Entrevista / Reunião Rápida',
      level: 'B1',
      icon: 'work',
      partner: 'Gestora (Claire)',
      steps: [
        { bot: 'Thanks for joining! Can you tell me briefly about your strengths?', pt: 'Obrigado por participar! Pode me falar brevemente sobre seus pontos fortes?', hint: 'I am organized, curious, and enjoy solving problems.', hintPt: 'Sou organizado, curioso e gosto de resolver problemas.' },
        { bot: 'Great. How do you usually handle tight deadlines?', pt: 'Ótimo. Como você costuma lidar com prazos apertados?', hint: 'I prioritize tasks and communicate clearly with the team.', hintPt: 'Priorizo tarefas e me comunico claramente com a equipe.' },
        { bot: 'Do you have any questions for me about the project?', pt: 'Você tem alguma pergunta para mim sobre o projeto?', hint: 'Yes, what is the main goal for the next three months?', hintPt: 'Sim, qual é a meta principal para os próximos três meses?' }
      ]
    }
  ],
  zh: [
    {
      id: 'zh-cafe',
      title: 'Pedindo em uma Cafeteria',
      level: 'A1',
      icon: 'local_cafe',
      partner: 'Atendente (小王)',
      steps: [
        { bot: '你好！欢迎光临，请问你想喝什么？', roman: 'Nǐ hǎo! Huānyíng guānglín, qǐngwèn nǐ xiǎng hē shénme?', pt: 'Olá! Bem-vindo, o que você gostaria de beber?', hint: '我想点一杯冰拿铁，谢谢。', hintRoman: 'Wǒ xiǎng diǎn yì bēi bīng nátiě, xièxie.', hintPt: 'Quero pedir um latte gelado, obrigado.' },
        { bot: '好的！要大杯还是中杯？', roman: 'Hǎo de! Yào dà bēi háishi zhōng bēi?', pt: 'Certo! Quer copo grande ou médio?', hint: '中杯就可以了。', hintRoman: 'Zhōng bēi jiù kěyǐ le.', hintPt: 'O médio está ótimo.' },
        { bot: '一共二十五块，请问怎么付款？', roman: 'Yígòng èrshíwǔ kuài, qǐngwèn zěnme fùkuǎn?', pt: 'No total são 25 yuans, como vai pagar?', hint: '我用手机付款。', hintRoman: 'Wǒ yòng shǒujī fùkuǎn.', hintPt: 'Vou pagar com o celular.' },
        { bot: '好的，请稍等！祝你今天愉快！', roman: 'Hǎo de, qǐng shāoděng! Zhù nǐ jīntiān yúkuài!', pt: 'Certo, aguarde um instante! Tenha um ótimo dia!', hint: '谢谢！再见！', hintRoman: 'Xièxie! Zàijiàn!', hintPt: 'Obrigado! Tchau!' }
      ]
    },
    {
      id: 'zh-intro',
      title: 'Apresentação Inicial',
      level: 'A1',
      icon: 'handshake',
      partner: 'Amiga (小李)',
      steps: [
        { bot: '你好！我叫小李，你叫什么名字？', roman: 'Nǐ hǎo! Wǒ jiào Xiǎo Lǐ, nǐ jiào shénme míngzi?', pt: 'Olá! Eu me chamo Xiao Li, qual o seu nome?', hint: '你好！很高兴认识你。', hintRoman: 'Nǐ hǎo! Hěn gāoxìng rènshi nǐ.', hintPt: 'Olá! Muito prazer em conhecer você.' },
        { bot: '你是哪国人？', roman: 'Nǐ shì nǎ guó rén?', pt: 'De qual país você é?', hint: '我是巴西人，我在学中文。', hintRoman: 'Wǒ shì Bāxī rén, wǒ zài xué zhōngwén.', hintPt: 'Sou brasileiro e estou estudando chinês.' },
        { bot: '你的中文很好！你喜欢中国菜吗？', roman: 'Nǐ de zhōngwén hěn hǎo! Nǐ xǐhuān zhōngguó cài ma?', pt: 'Seu chinês é muito bom! Você gosta de comida chinesa?', hint: '非常喜欢！尤其是饺子。', hintRoman: 'Fēicháng xǐhuān! Yóuqí shì jiǎozi.', hintPt: 'Gosto muito! Principalmente guioza.' }
      ]
    },
    {
      id: 'zh-dir',
      title: 'Pedindo Direções',
      level: 'A2',
      icon: 'directions',
      partner: 'Local (张先生)',
      steps: [
        { bot: '你好，请问需要帮忙吗？', roman: 'Nǐ hǎo, qǐngwèn xūyào bāngmáng ma?', pt: 'Olá, precisa de ajuda?', hint: '请问地铁站在哪里？', hintRoman: 'Qǐngwèn dìtiězhàn zài nǎlǐ?', hintPt: 'Com licença, onde fica a estação de metrô?' },
        { bot: '一直往前走，然后在路口左转。', roman: 'Yìzhí wǎng qián zǒu, ránhòu zài lùkǒu zuǒzhuǎn.', pt: 'Siga sempre em frente e depois vire à esquerda no cruzamento.', hint: '走路要多久？', hintRoman: 'Zǒulù yào duōjiǔ?', hintPt: 'Quanto tempo leva a pé?' },
        { bot: '大概五分钟就到了。', roman: 'Dàgài wǔ fēnzhōng jiù dào le.', pt: 'Chega em cerca de cinco minutos.', hint: '太感谢你了！', hintRoman: 'Tài gǎnxiè nǐ le!', hintPt: 'Muito obrigado!' }
      ]
    }
  ],
  ko: [
    {
      id: 'ko-cafe',
      title: 'Pedindo em uma Cafeteria',
      level: 'A1',
      icon: 'local_cafe',
      partner: 'Atendente (민수)',
      steps: [
        { bot: '안녕하세요! 주문하시겠어요?', roman: 'Annyeonghaseyo! Jumunhasigesseoyo?', pt: 'Olá! Gostaria de fazer seu pedido?', hint: '아이스 아메리카노 한 잔 주세요.', hintRoman: 'Aiseu amerikano han jan juseyo.', hintPt: 'Um americano gelado, por favor.' },
        { bot: '여기서 드시고 가세요, 아니면 포장해 드릴까요?', roman: 'Yeogiseo deusigo gaseyo, animyeon pojanghae deurilkkayo?', pt: 'Vai consumir aqui ou é para viagem?', hint: '포장해 주세요.', hintRoman: 'Pojanghae juseyo.', hintPt: 'Para viagem, por favor.' },
        { bot: '네, 사천오백 원입니다. 카드로 결제하시겠어요?', roman: 'Ne, sacheonobaek wonimnida. Kadeuro gyeoljehasigesseoyo?', pt: 'Certo, fica 4.500 wons. Vai pagar no cartão?', hint: '네, 카드로 할게요. 감사합니다!', hintRoman: 'Ne, kadeuro halgeyo. Gamsahamnida!', hintPt: 'Sim, no cartão. Obrigado!' }
      ]
    },
    {
      id: 'ko-intro',
      title: 'Apresentação e Cultura',
      level: 'A1',
      icon: 'handshake',
      partner: 'Amiga (지수)',
      steps: [
        { bot: '안녕하세요! 저는 지수예요. 어느 나라에서 오셨어요?', roman: 'Annyeonghaseyo! Jeoneun Jisuyeyo. Eoneu naraeseo osyeosseoyo?', pt: 'Olá! Eu sou a Jisu. De qual país você veio?', hint: '안녕하세요! 브라질에서 왔어요.', hintRoman: 'Annyeonghaseyo! Beurajireseo wasseoyo.', hintPt: 'Olá! Vim do Brasil.' },
        { bot: '우와, 반가워요! 한국어 공부한 지 얼마나 됐어요?', roman: 'Uwa, bangawoyo! Hangugeo gongbuhan ji eolmana dwaesseoyo?', pt: 'Uau, prazer! Há quanto tempo estuda coreano?', hint: '조금씩 매일 연습하고 있어요.', hintRoman: 'Jogeumssik maeil yeonseupago isseoyo.', hintPt: 'Estou praticando um pouco todos os dias.' },
        { bot: '대단해요! 앞으로도 화이팅!', roman: 'Daedanhaeyo! Apeurodo hwaiting!', pt: 'Incrível! Força daqui em diante!', hint: '감사합니다! 계속 연락해요.', hintRoman: 'Gamsahamnida! Gyesok yeollakhaeyo.', hintPt: 'Obrigado! Vamos continuar em contato.' }
      ]
    },
    {
      id: 'ko-restaurant',
      title: 'No Restaurante Coreano',
      level: 'A2',
      icon: 'restaurant',
      partner: 'Garçom (준호)',
      steps: [
        { bot: '어서 오세요! 몇 분이세요?', roman: 'Eoseo oseyo! Myeot buniseyo?', pt: 'Bem-vindo! Quantas pessoas?', hint: '두 명이에요. 메뉴판 주세요.', hintRoman: 'Du myeongieyo. Menyupan juseyo.', hintPt: 'Duas pessoas. O cardápio, por favor.' },
        { bot: '비빔밥이 맛있어요. 맵게 해 드릴까요?', roman: 'Bibimbabi masisseoyo. Maepge hae deurilkkayo?', pt: 'O bibimbap está delicioso. Quer apimentado?', hint: '안 맵게 해 주세요.', hintRoman: 'An maepge hae juseyo.', hintPt: 'Por favor, faça sem pimenta.' },
        { bot: '알겠습니다! 맛있게 드세요.', roman: 'Algetseumnida! Masitge deuseyo.', pt: 'Entendido! Bom apetite.', hint: '잘 먹겠습니다!', hintRoman: 'Jal meokgetseumnida!', hintPt: 'Vou comer bem! (Obrigado pela refeição)' }
      ]
    }
  ],
  fr: [
    {
      id: 'fr-cafe',
      title: 'Pedindo em uma Padaria/Café',
      level: 'A1',
      icon: 'local_cafe',
      partner: 'Atendente (Camille)',
      steps: [
        { bot: "Bonjour ! Qu'est-ce que je vous sers aujourd'hui ?", pt: 'Bom dia! O que posso servir para você hoje?', hint: 'Bonjour ! Un café crème et un croissant, sil vous plaît.', hintPt: 'Bom dia! Um café com leite e um croissant, por favor.' },
        { bot: 'Très bien ! Sur place ou à emporter ?', pt: 'Muito bem! Para comer aqui ou para viagem?', hint: 'Sur place, sil vous plaît.', hintPt: 'Para comer aqui, por favor.' },
        { bot: "Cela fait cinq euros cinquante. Ce sera tout ?", pt: 'Fica cinco euros e cinquenta. Vai ser só isso?', hint: 'Oui, merci. Je peux payer par carte ?', hintPt: 'Sim, obrigado. Posso pagar no cartão?' },
        { bot: 'Bien sûr ! Bonne journée !', pt: 'Com certeza! Tenha um ótimo dia!', hint: 'Merci beaucoup, bonne journée à vous aussi !', hintPt: 'Muito obrigado, ótimo dia para você também!' }
      ]
    },
    {
      id: 'fr-intro',
      title: 'Apresentação Inicial',
      level: 'A1',
      icon: 'handshake',
      partner: 'Amigo (Thomas)',
      steps: [
        { bot: "Salut ! Je m'appelle Thomas. Et toi ?", pt: 'Oi! Meu nome é Thomas. E o seu?', hint: 'Enchanté Thomas ! Je viens du Brésil.', hintPt: 'Prazer Thomas! Eu venho do Brasil.' },
        { bot: 'Super ! Est-ce que tu aimes apprendre le français ?', pt: 'Legal! Você gosta de aprender francês?', hint: 'Oui, beaucoup ! Je pratique tous les jours.', hintPt: 'Sim, muito! Eu pratico todos os dias.' },
        { bot: 'Bravo ! Tu parles déjà très bien. Restons en contact !', pt: 'Parabéns! Você já fala muito bem. Vamos manter contato!', hint: 'Merci ! À bientôt !', hintPt: 'Obrigado! Até breve!' }
      ]
    },
    {
      id: 'fr-dir',
      title: 'Pedindo Direções em Paris',
      level: 'A2',
      icon: 'directions',
      partner: 'Moradora (Marie)',
      steps: [
        { bot: 'Bonjour ! Vous cherchez quelque chose ?', pt: 'Bom dia! Você está procurando alguma coisa?', hint: 'Excusez-moi, où est la station de métro ?', hintPt: 'Com licença, onde fica a estação de metrô?' },
        { bot: "C'est tout droit, puis prenez la deuxième rue à gauche.", pt: 'É sempre em frente, depois pegue a segunda rua à esquerda.', hint: 'Est-ce que cest loin à pied ?', hintPt: 'É longe a pé?' },
        { bot: 'Non, seulement cinq minutes !', pt: 'Não, apenas cinco minutos!', hint: 'Merci infiniment !', hintPt: 'Muito obrigado!' }
      ]
    }
  ]
};

export function initConversationScenario(langId, scenarioId = null) {
  const list = CONVERSATION_SCENARIOS[langId] || [];
  if (!list.length) return null;
  const chosen = list.find(s => s.id === scenarioId) || list[0];
  convState.lang = langId;
  convState.scenarioId = chosen.id;
  convState.stepIdx = 0;
  convState.completed = false;
  convState.isListening = false;
  convState.lastError = '';
  const first = chosen.steps[0];
  convState.messages = [
    { role: 'bot', text: first.bot, roman: first.roman || '', pt: first.pt }
  ];
  return chosen;
}

export function getActiveScenario(langId) {
  const list = CONVERSATION_SCENARIOS[langId] || [];
  if (convState.lang !== langId || !convState.scenarioId || !list.some(s => s.id === convState.scenarioId)) {
    return initConversationScenario(langId);
  }
  return list.find(s => s.id === convState.scenarioId);
}

function normalizeForScore(str, langId) {
  const lower = String(str || '').toLowerCase();
  if (langId === 'zh' || langId === 'ko') {
    return lower.replace(/[\s.,!?。，！？'"'’~:;()\-]/g, '');
  }
  return lower
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function scoreReply(spoken, target, langId) {
  const sNorm = normalizeForScore(spoken, langId);
  const tNorm = normalizeForScore(target, langId);
  if (!sNorm) return 0;
  if (!tNorm) return 100;
  if (langId === 'zh' || langId === 'ko') {
    const tChars = new Set(tNorm.split(''));
    let hits = 0;
    for (const ch of tChars) {
      if (sNorm.includes(ch)) hits++;
    }
    return Math.min(100, Math.round((hits / Math.max(1, tChars.size)) * 100));
  }
  const sWords = new Set(sNorm.split(' ').filter(Boolean));
  const tWords = tNorm.split(' ').filter(Boolean);
  let hits = 0;
  for (const w of tWords) {
    if (sWords.has(w)) hits++;
  }
  return Math.min(100, Math.round((hits / Math.max(1, tWords.length)) * 100));
}

export function renderConversation(langId) {
  const meta = LANG_META[langId];
  const scenarios = CONVERSATION_SCENARIOS[langId] || [];
  const active = getActiveScenario(langId);
  const hasSpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const currentStep = active ? active.steps[convState.stepIdx] : null;

  return `
    <div class="space-y-6 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: meta.name, href: `#/${langId}` },
        { label: 'Conversação Gratuita' }
      ])}

      <!-- Header -->
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="max-w-2xl">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${meta.softBg} ${meta.textAccent} text-xs font-bold mb-2">
            ${icon('mic', 'ms-sm')}
            <span>100% Gratuito · Sem API paga</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Simulador de Conversação por Voz (${meta.name})
          </h1>
          <p class="text-sm text-slate-500 mt-1">
            Ouça seu parceiro (normal ou devagar), responda falando no microfone do navegador ou digitando, e receba feedback instantâneo.
          </p>
        </div>

        <a href="#/${langId}/roadmap" class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition shrink-0">
          ${icon('route', 'ms-sm')}
          <span>Ver Trilha de Fluência</span>
        </a>
      </div>

      ${
        !hasSpeechRec
          ? `
            <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
              ${icon('info', 'ms-md shrink-0')}
              <span>Seu navegador não oferece reconhecimento de voz nativo (Web Speech API). Recomendamos Google Chrome ou Edge para usar o microfone, ou use o campo de texto abaixo normalmente.</span>
            </div>
          `
          : ''
      }

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <!-- Scenarios sidebar -->
        <aside class="lg:col-span-4 space-y-2.5">
          <h2 class="text-sm font-extrabold text-slate-700 uppercase tracking-wider px-1">Escolha um cenário</h2>
          ${scenarios.map(s => {
            const isSel = active && s.id === active.id;
            return `
              <button type="button" data-conv-scenario="${s.id}"
                class="w-full text-left p-4 rounded-2xl border transition flex items-center gap-3 ${
                  isSel
                    ? `${meta.softBg} ${meta.softBorder} ring-2 ${meta.ring}`
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }">
                <div class="w-10 h-10 rounded-xl ${isSel ? `${meta.badgeBg} text-white` : 'bg-slate-100 text-slate-600'} flex items-center justify-center shrink-0">
                  ${icon(s.icon, 'ms-md')}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(s.title)}</span>
                    <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200">${s.level}</span>
                  </div>
                  <div class="text-xs text-slate-500 mt-0.5">${escapeHtml(s.partner)} · ${s.steps.length} turnos</div>
                </div>
              </button>
            `;
          }).join('')}

          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5 mt-4">
            <div class="font-extrabold text-slate-800 flex items-center gap-1.5">
              ${icon('tips_and_updates', 'ms-sm text-amber-500')}
              <span>Como funciona grátis?</span>
            </div>
            <p>O app usa a <strong>Web Speech API</strong> nativa do seu navegador: o reconhecimento de fala e a síntese de áudio rodam sem chaves pagas.</p>
          </div>
        </aside>

        <!-- Chat & voice area -->
        <section class="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl ${meta.badgeBg} text-white flex items-center justify-center">
                ${icon(active ? active.icon : 'forum', 'ms-sm')}
              </div>
              <div>
                <div class="text-sm font-extrabold text-slate-900">${escapeHtml(active ? active.title : '')}</div>
                <div class="text-[11px] text-slate-500">Parceiro: ${escapeHtml(active ? active.partner : '')}</div>
              </div>
            </div>
            <button type="button" id="btn-conv-restart" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition">
              ${icon('refresh', 'ms-sm')}
              <span>Reiniciar</span>
            </button>
          </div>

          <!-- Messages -->
          <div id="conv-messages" class="p-5 space-y-4 max-h-[420px] overflow-y-auto">
            ${convState.messages.map(m => {
              if (m.role === 'bot') {
                return `
                  <div class="flex items-start gap-3">
                    <div class="w-8 h-8 rounded-lg ${meta.softBg} ${meta.textAccent} flex items-center justify-center shrink-0">
                      ${icon('support_agent', 'ms-sm')}
                    </div>
                    <div class="bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-sm p-3.5 max-w-[88%]">
                      <div class="dialogue-display font-bold text-slate-900 font-native">${escapeHtml(m.text)}</div>
                      ${m.roman ? `<div class="text-xs font-semibold ${meta.textAccent} mt-1">${escapeHtml(m.roman)}</div>` : ''}
                      <div class="text-xs text-slate-500 mt-1">${escapeHtml(m.pt)}</div>
                      <div class="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <button type="button" data-speak="${escapeHtml(m.text)}" data-lang="${langId}"
                          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition">
                          ${icon('volume_up', 'ms-sm')} Ouvir
                        </button>
                        <button type="button" data-speak-slow="${escapeHtml(m.text)}" data-lang="${langId}"
                          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 transition">
                          ${icon('slow_motion_video', 'ms-sm')} Ler devagar
                        </button>
                        <button type="button" data-magnify="${escapeHtml(m.text)}" data-roman="${escapeHtml(m.roman || '')}" data-pt="${escapeHtml(m.pt || '')}" data-lang="${langId}"
                          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition">
                          ${icon('zoom_in', 'ms-sm')} Lupa
                        </button>
                      </div>
                    </div>
                  </div>
                `;
              }
              const badgeCls = m.score >= 70 ? 'bg-emerald-100 text-emerald-800' : m.score >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800';
              return `
                <div class="flex justify-end">
                  <div class="${meta.badgeBg} text-white rounded-2xl rounded-tr-sm p-3.5 max-w-[85%]">
                    <div class="text-sm font-semibold font-native">${escapeHtml(m.text)}</div>
                    ${
                      typeof m.score === 'number'
                        ? `<div class="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeCls}">
                             ${icon(m.score >= 70 ? 'check_circle' : 'info', 'ms-sm')}
                             Semelhança com a dica: ${m.score}%
                           </div>`
                        : ''
                    }
                  </div>
                </div>
              `;
            }).join('')}

            ${
              convState.completed
                ? `
                  <div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                    <div class="text-emerald-700 flex justify-center">${icon('emoji_events', 'ms-xl ms-filled')}</div>
                    <div class="text-sm font-extrabold text-emerald-900">Diálogo concluído! +20 XP</div>
                    <p class="text-xs text-emerald-800">Excelente prática! Repita em voz alta ou escolha outro cenário ao lado para ganhar ainda mais confiança.</p>
                  </div>
                `
                : ''
            }
          </div>

          <!-- Active Hint & Controls -->
          ${
            !convState.completed && currentStep
              ? `
                <div class="p-5 border-t border-slate-100 bg-slate-50/70 space-y-3">
                  <div class="p-3.5 rounded-2xl bg-white border border-slate-200">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Dica de resposta sugerida</span>
                      <div class="flex items-center gap-1.5">
                        <button type="button" data-speak="${escapeHtml(currentStep.hint)}" data-lang="${langId}"
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-bold text-slate-700 hover:bg-slate-200">
                          ${icon('volume_up', 'ms-sm')} Ouvir dica
                        </button>
                        <button type="button" data-speak-slow="${escapeHtml(currentStep.hint)}" data-lang="${langId}"
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100">
                          ${icon('slow_motion_video', 'ms-sm')} Devagar
                        </button>
                      </div>
                    </div>
                    <div class="word-display font-bold text-slate-900 font-native mt-1.5">${escapeHtml(currentStep.hint)}</div>
                    ${currentStep.hintRoman ? `<div class="text-xs font-semibold ${meta.textAccent} mt-0.5">${escapeHtml(currentStep.hintRoman)}</div>` : ''}
                    <div class="text-xs text-slate-500 mt-0.5">${escapeHtml(currentStep.hintPt)}</div>
                  </div>

                  ${
                    convState.lastError
                      ? `<div class="text-xs text-rose-600 font-semibold">${escapeHtml(convState.lastError)}</div>`
                      : ''
                  }

                  <form id="conv-reply-form" class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <button type="button" id="btn-conv-mic"
                      class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition shrink-0 ${
                        convState.isListening
                          ? 'bg-rose-600 text-white animate-pulse'
                          : `${meta.btnBg} text-white`
                      }">
                      ${icon(convState.isListening ? 'mic_off' : 'mic', 'ms-md')}
                      <span>${convState.isListening ? 'Ouvindo...' : 'Falar'}</span>
                    </button>

                    <input id="conv-text-input" type="text"
                      placeholder="Ou digite sua resposta em ${meta.name}..."
                      class="flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500" />

                    <button type="submit"
                      class="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition shrink-0">
                      ${icon('send', 'ms-sm')}
                      <span>Enviar</span>
                    </button>
                  </form>
                </div>
              `
              : ''
          }
        </section>
      </div>
    </div>
  `;
}
