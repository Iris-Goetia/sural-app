# Sural-ийг ажиллуулах заавар

Энэ хавтас бол Sural аппын эх код. Эхлээд вэб хувилбарыг ажиллуулж бүх дэлгэц, товч, давтлагын урсгалыг туршина. Дараа нь Android/iOS native төслийг үүсгэж дэлгүүрийн бэлтгэлд орно.

## 1. Компьютер дээр бэлтгэх

1. **Node.js 24+** суулгана.
2. Энэ `sural-app` хавтсыг задлана.
3. Хавтас дотор Terminal / PowerShell нээнэ.
4. Дараах командыг ажиллуулна:

```bash
npm install
npm run dev
```

Terminal дээр гарсан `http://localhost:5173` хаягийг browser-оор нээнэ. Гар утсаар туршихдаа компьютер болон утас нэг Wi-Fi-д холбогдсон байх ба Vite-ийн `--host 0.0.0.0` тохиргоогоор гарсан LAN хаягийг ашиглана.

## 2. AI үүсгэгчийг асаах

Одоогийн байдлаар апп AI сервергүй байсан ч локал энгийн үүсгэгчээр карт, сорил үүсгэж чадна. Жинхэнэ AI холболт идэвхжүүлэхэд API key хэрэгтэй.

1. `.env.example` файлыг `.env` нэрээр хуулна.
2. `.env` дотор `OPENAI_API_KEY` утгаа оруулна.
3. Шинэ Terminal нээгээд:

```bash
npm run server
```

4. Эхний Terminal дээр `npm run dev` ажиллаж байгаа эсэхийг шалгана.
5. Production API ашиглахад Supabase Auth-ийг тохируулж, native build хийх үед `VITE_API_BASE_URL` болон серверийн `CORS_ORIGINS`-ийг өөрийн HTTPS домэйнд тааруулна.

**API түлхүүрээ хэнд ч явуулахгүй, GitHub-д оруулахгүй, аппын frontend кодонд бичихгүй.** Зөвхөн серверийн `.env` файлд хадгална.

## 3. Өдөр тутмын сануулга (iOS / Android)

Тохиргоо → Өдөр тутмын сануулга хэсгээс цаг сонгоод “Өдөр бүр сануулах” дарна. iOS эсвэл Android мэдэгдлийн зөвшөөрөл асуухад зөвшөөрнө. Энэ нь төхөөрөмж дээр ажиллах локал сануулга бөгөөд серверт мэдээлэл илгээхгүй. Android 12+ төхөөрөмж дээр OS-ийн батерей болон alarm бодлогоос шалтгаалан яг минутдаа бус бага зэрэг хоцорч ирж болно. Вэб preview дээр ажиллахгүй.

## 4. Cloud бүртгэл / нөөц асаах (сонголтоор)

Supabase төсөл ашиглах бол `SUPABASE_SETUP_MN.md` зааврыг дагана. Энэ нь бүртгэл, client-side шифрлэсэн backup, cloud сэргээх болон бүртгэл устгах Edge Function-ийг тохируулна. Supabase service-role key-г аппын frontend-д хэзээ ч оруулахгүй.

## 5. Android build үүсгэх

Windows эсвэл macOS дээр Android Studio 2026.1.4+ болон Android SDK суулгана. Дараа нь:

```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Android Studio-д нээгдсэний дараа физик утас болон emulator дээр шалгана. Дэлгүүрт оруулахдаа release signing тохируулж `.aab` (Android App Bundle) гаргана.

## 6. iPhone / App Store build

iOS native build хийхэд macOS, Xcode 27.0+ болон Apple Developer эрх шаардлагатай. Mac байхгүй бол macOS cloud build үйлчилгээ ашиглаж болно.

```bash
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```

Xcode дээр Bundle Identifier, signing, icon, launch screen, privacy declarations болон deployment target-ийг шалгаж физик iPhone дээр туршина. Дараа нь App Store Connect-оор TestFlight, улмаар App Review рүү илгээнэ.

## 7. Дэлгүүрт орохоос өмнө

- Бүх текст, AI хариуг бодит хичээлийн материал дээр турших.
- Алдаа, удаашрал, PDF импорт, offline горим, жижиг дэлгэцийн дизайн шалгах.
- AI хэрэглэгчийн материалын текстийг серверээр дамжуулан AI үйлчилгээ рүү илгээдгийг ил тод тайлбарлах.
- Нууцлалын бодлогод эзэмшигчийн имэйл, серверийн үйлчилгээ, мэдээлэл хадгалах хугацаа, устгах журмыг бүрэн оруулах.
- Support URL, Privacy Policy URL, дэлгүүрийн тайлбар, icon, бодит screenshot бэлтгэх.
- Google Play-ийн шинэ хувийн developer account-д тавигдах closed testing нөхцөлийг тухайн Play Console дээр шалгах.

**Туршилт:** `npm test` нь backup шифрлэлт болон spaced-repetition дүрмийн 12 unit test ажиллуулна.

**Анхаарах нь:** Одоогийн архив бол source code. App Store / Google Play-д шууд upload хийх гарын үсэгтэй `.ipa` эсвэл `.aab` файл биш.
