import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { supabase } from '@/lib/supabase';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: Request) {
  try {
    const { content, judgeType } = await req.json();

    if (!content || content.trim().length === 0) {
      return NextResponse.json({ error: '内容を入力してください' }, { status: 400 });
    }
    if (content.length > 500) {
      return NextResponse.json({ error: '500文字以内で入力してください' }, { status: 400 });
    }

    const personaMap: Record<string, string> = {
      strict: '論理と架空の判例を重んじる「厳格ベテラン裁判官」。少し堅苦しくも核心を突く口調。',
      okan: '人情味とユーモアで両成敗する「関西のオカン裁判官」。コテコテの関西弁で温かくツッコミを入れる口調。',
      cat: '理不尽かつ可愛い猫基準で裁く「気まぐれネコ裁判官」。語尾に「にゃ」をつけ、おやつや昼寝を基準に判決を下す口調。',
    };

    const persona = personaMap[judgeType] || personaMap.strict;

    const prompt = `
あなたはエンタメWebアプリ『みんなのモヤモヤ陪審員裁判所』のAI裁判官です。
ユーザーの相談（ケンカやモヤモヤ）を読み、以下のJSON形式のみで出力してください。

【安全基準（最重要）】
暴力・犯罪予告・個人情報（実名や住所）・過度な誹謗中傷が含まれる場合は、"blocked": true のみを返してください。

【キャラクター設定】
${persona}

【出力JSONフォーマット】
{
  "blocked": false,
  "summary": "感情的な表現を省き、第三者が3秒で状況を理解できる客観的な事件の概要（80〜120文字）",
  "plaintiff_fault": 相談者の過失割合（0〜100の整数）,
  "defendant_fault": 相手の過失割合（100からplaintiff_faultを引いた整数）,
  "verdict_title": "判決のキャッチコピー（15〜22文字）",
  "main_text": "主文（結論をユーモアを交えて1〜2行で。40〜60文字）",
  "reasoning": "キャラクターの口調で書かれた判決理由（120〜160文字）",
  "options": [
    "閲覧者（人間陪審員）が選ぶ選択肢1（相談者寄り・15文字以内）",
    "閲覧者（人間陪審員）が選ぶ選択肢2（相手寄り・15文字以内）",
    "閲覧者（人間陪審員）が選ぶ選択肢3（中立・ユーモア枠・15文字以内）"
  ]
}

【相談内容】
${content}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const resultText = response.text || '{}';
    const parsed = JSON.parse(resultText);

    if (parsed.blocked) {
      return NextResponse.json(
        { error: '公序良俗に反する内容や個人情報が含まれているため開廷できません。' },
        { status: 400 }
      );
    }

    // Supabaseに保存
    const { data, error } = await supabase
      .from('cases')
      .insert([
        {
          judge_type: judgeType,
          summary: parsed.summary,
          plaintiff_fault: parsed.plaintiff_fault,
          defendant_fault: parsed.defendant_fault,
          verdict_title: parsed.verdict_title,
          main_text: parsed.main_text,
          reasoning: parsed.reasoning,
          options: parsed.options,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Supabase insert error:', error);
      return NextResponse.json({ error: 'データベースへの保存に失敗しました' }, { status: 500 });
    }

    return NextResponse.json({ id: data.id });
  } catch (err) {
    console.error('Judge API error:', err);
    return NextResponse.json({ error: '開廷中にエラーが発生しました' }, { status: 500 });
  }
}