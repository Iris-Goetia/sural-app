# Sural — Supabase тохируулах заавар

Энэ алхам заавал шаардлагатай биш. Supabase тохируулахгүй байсан ч Sural төхөөрөмж дээрээ ажиллана. Харин бүртгэл, төхөөрөмж хоорондын нөөц, cloud account устгалын үйлдэлд Supabase төсөл шаардлагатай.

## 1. Supabase төсөл үүсгэх

1. Supabase дээр шинэ project үүсгэнэ.
2. Project URL болон anon / publishable key-г авна.
3. SQL Editor нээж `supabase/schema.sql` файлын агуулгыг ажиллуулна.
4. Authentication → Providers хэсэгт Email provider-ийг идэвхжүүлнэ.
5. Authentication → URL Configuration хэсэгт хөгжүүлэлтийн болон production redirect URL-уудыг зөв тохируулна.

## 2. Environment тохиргоо

`.env.example`-ийг `.env` болгон хуулж дараах утгуудыг бөглөнө:

```env
OPENAI_API_KEY=                 # OpenAI key; зөвхөн сервер талд
OPENAI_MODEL=gpt-4.1-mini
PORT=8787
VITE_API_BASE_URL=https://YOUR_API_HOST
CORS_ORIGINS=https://YOUR_WEB_APP,capacitor://localhost,http://localhost

VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY

SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

`VITE_API_BASE_URL` нь native app-аас дуудлага хийх HTTPS API хост. Вэб болон API нэг origin-той бол хоосон үлдээж болно. `CORS_ORIGINS`-д web domain, iOS-ийн `capacitor://localhost`, Android-ийн `http://localhost` origin-уудыг яг тааруулж оруулна. Express сервер `.env` файлыг `dotenv` ашиглан уншина; production hosting дээр нууц хувьсагчдыг host-ийн secret manager-д тохируулна. `VITE_` хувьсагчид app bundle-д ордог тул зөвхөн нийтэд ашиглах зориулалттай anon / publishable key ашиглана. Service-role key-г `.env`-ийн frontend талд, GitHub-д, эсвэл аппын кодонд хэзээ ч бүү байрлуул.

## 3. API нэвтрэлт ба native домэйн

Production орчинд Sural AI API нь Supabase access token-ийг сервер дээр шалгана. App-аас `/api/study/generate` хүсэлт илгээхэд нэвтэрсэн хэрэглэгчийн access token Authorization header-д дамжина. `SUPABASE_URL` болон `SUPABASE_ANON_KEY`-г API серверийн орчинд заавал тохируул; `NODE_ENV=production` үед эдгээргүй бол AI generation хаалттай байна.

Android / iOS webview нь API серверээс тусдаа origin ашиглаж болзошгүй. Тиймээс native build хийхдээ `VITE_API_BASE_URL`-ийг production API-ийн HTTPS origin болгож build хийнэ. Серверийн `CORS_ORIGINS`-д зөвхөн бодит app origin-уудыг оруулна.

## 4. Бүртгэл устгах Edge Function

Sural Settings доторх “Бүртгэл устгах” товч дараах function-ийг дуудна. Deploy хийгээгүй үед энэ товч амжилтгүй болох тул production build гаргахаас өмнө function-ийг байршуулна.

Supabase CLI ашиглан project-тойгоо холбогдоод:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy delete-account
```

Supabase-managed Edge Function орчин дахь `SUPABASE_URL` болон `SUPABASE_SERVICE_ROLE_KEY` secret-ийг ашиглана. Service-role key-г frontend болон `.env`-ийн `VITE_` тохиргоонд оруулахгүй.

## 5. Шифрлэсэн cloud backup

1. Sural Settings → Бүртгэл ба үүлэн нөөц хэсэгт email/password бүртгэл үүсгэнэ.
2. Имэйл баталгаажуулалт идэвхтэй бол имэйлээ баталгаажуулна.
3. Хоёр төхөөрөмж дээр ижил бүртгэлээр нэвтэрнэ.
4. 12-оос дээш тэмдэгттэй тусдаа backup passphrase оруулна.
5. Эхний төхөөрөмж дээр “Шифрлээд Cloud-д хадгалах” дарна.
6. Хоёр дахь төхөөрөмж дээр ижил passphrase оруулаад “Cloud нөөц сэргээх” дарна.

### Чухал

- Нөөц upload / restore нь автоматаар биш, хэрэглэгчийн гар ажиллагаатай.
- Материалын текст Supabase руу plaintext хэлбэрээр илгээгдэхгүй. Browser дээр AES-256-GCM-ээр шифрлээд ciphertext upload хийнэ.
- Backup passphrase-г Supabase-д хадгалахгүй. Нууц үгээ алдвал backup тайлагдахгүй.
- Нэг хэрэглэгчийн нэг cloud snapshot хадгалагдана. Upload нь өмнөх snapshot-ийг шинэчилнэ; merge/conflict resolution байхгүй.
- Бүртгэл устгах нь cloud account болон backup row-г устгана. Бусад төхөөрөмж дээр үлдсэн local copies-ийг тухайн төхөөрөмж дээрээс тусад нь цэвэрлэнэ.

## 6. Production checklist

- Supabase Auth email templates, SMTP, redirect URL-уудыг бодит домэйнд тааруулах.
- RLS policy-г өөрийн Supabase project дээр шалгах.
- Edge Function-ийг туршиж үзэх: зөв user access token-той үед л account deletion ажиллах ёстой.
- Нөөц шифрлэлт / тайлалтын урсгалыг өөр төхөөрөмж, өөр browser дээр шалгах.
- Нууц үг буруу, backup row байхгүй, network тасарсан, backup payload эвдэрсэн тохиолдлыг турших.
- Supabase Auth болон OpenAI хэрэглээний квот / өртгийн дээд хязгаар тохируулах.
- Privacy Policy болон дэлгүүрийн Data Safety / App Privacy мэдүүлгийг бодит data flow-той тулгах.
