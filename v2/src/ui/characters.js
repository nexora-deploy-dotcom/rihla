// شخصيات رحلة — صورة واحدة لكل شخصية.
// تبديل شكل أي شخصية = تغيير سطر واحد في AVATARS (مسار الصورة بس).
// ملاحظة: وكيل التصميم بيجهّز رسمة الولد المطابقة لكيريو؛ لما تخلص، بدّل المسار هنا وبس.
// مفيش أي كشكول في المنصة — الولد هو الشخصية الوحيدة، ورفيق اسم المعلّم في النص.

export const AVATARS = {
  rafiq: './assets/characters/boy.svg',
  lloyd: './assets/characters/boy.svg'
};

// نستخدم صورة واحدة لكل الشخصيتين لحد ما رسمة لويد تيجي.
export const character = (who = 'rafiq', _state = 'explain', size = 72) => {
  const src = AVATARS[who] || AVATARS.rafiq;
  return `<img class="char" src="${src}" alt="" width="${size}" height="${size}" decoding="async" onerror="this.style.display='none'" style="width:${size}px;height:${size}px;object-fit:contain" />`;
};
