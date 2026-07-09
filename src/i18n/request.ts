import { cookies } from 'next/headers';

export default async function getRequestConfig() {
  const cookieStore = await cookies();
  const locale = cookieStore.get('locale')?.value || 'zh';
  
  const messages = locale === 'zh' 
    ? (await import('@/locales/zh.json')).default
    : (await import('@/locales/en.json')).default;
  
  return { locale, messages, timeZone: 'Asia/Shanghai' };
}
