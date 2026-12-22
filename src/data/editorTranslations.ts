const phrases = [
  'Text annotations',
  'Add text to a page, then select a note to edit or remove it.',
  'Text', 'Place text on page', 'Add at default position', 'Update text', 'Move text',
  'Cancel', 'Click the preview to place text.', 'Could not render this PDF preview.', 'PDF page preview',
  'Please choose a PDF smaller than 25 MB.',
] as const;

const translations: Record<string, string[]> = {
  es: ['Anotaciones de texto','Añade texto a una página y selecciona una nota para editarla o eliminarla.','Texto','Colocar texto en la página','Añadir en la posición predeterminada','Actualizar texto','Mover texto','Cancelar','Haz clic en la vista previa para colocar el texto.','No se pudo mostrar la vista previa del PDF.','Vista previa de la página PDF','Elige un PDF de menos de 25 MB.'],
  fr: ['Annotations de texte','Ajoutez du texte à une page, puis sélectionnez une note pour la modifier ou la supprimer.','Texte','Placer le texte sur la page','Ajouter à la position par défaut','Mettre à jour le texte','Déplacer le texte','Annuler','Cliquez sur l’aperçu pour placer le texte.','Impossible d’afficher cet aperçu PDF.','Aperçu de la page PDF','Choisissez un PDF de moins de 25 Mo.'],
  de: ['Textanmerkungen','Fügen Sie Text hinzu und wählen Sie eine Notiz zum Bearbeiten oder Entfernen aus.','Text','Text auf der Seite platzieren','An Standardposition hinzufügen','Text aktualisieren','Text verschieben','Abbrechen','Klicken Sie in die Vorschau, um Text zu platzieren.','Die PDF-Vorschau konnte nicht angezeigt werden.','PDF-Seitenvorschau','Wählen Sie eine PDF-Datei unter 25 MB.'],
  hi: ['टेक्स्ट टिप्पणियाँ','पेज पर टेक्स्ट जोड़ें, फिर नोट को संपादित करने या हटाने के लिए चुनें।','टेक्स्ट','पेज पर टेक्स्ट रखें','डिफ़ॉल्ट स्थान पर जोड़ें','टेक्स्ट अपडेट करें','टेक्स्ट स्थानांतरित करें','रद्द करें','टेक्स्ट रखने के लिए पूर्वावलोकन पर क्लिक करें।','PDF का पूर्वावलोकन दिखाया नहीं जा सका।','PDF पेज का पूर्वावलोकन','25 MB से छोटी PDF चुनें।'],
  pt: ['Anotações de texto','Adicione texto à página e selecione uma nota para editar ou remover.','Texto','Posicionar texto na página','Adicionar na posição padrão','Atualizar texto','Mover texto','Cancelar','Clique na prévia para posicionar o texto.','Não foi possível exibir a prévia do PDF.','Prévia da página PDF','Escolha um PDF com menos de 25 MB.'],
  zh: ['文字批注','在页面上添加文字，然后选择批注进行编辑或删除。','文字','在页面上放置文字','添加到默认位置','更新文字','移动文字','取消','点击预览以放置文字。','无法显示此 PDF 预览。','PDF 页面预览','请选择小于 25 MB 的 PDF。'],
  ar: ['تعليقات نصية','أضف نصًا إلى الصفحة ثم اختر ملاحظة لتعديلها أو حذفها.','النص','وضع النص على الصفحة','إضافة في الموضع الافتراضي','تحديث النص','نقل النص','إلغاء','انقر على المعاينة لوضع النص.','تعذر عرض معاينة PDF.','معاينة صفحة PDF','اختر ملف PDF أصغر من 25 ميغابايت.'],
  ja: ['テキスト注釈','ページにテキストを追加し、注釈を選択して編集または削除します。','テキスト','ページにテキストを配置','既定の位置に追加','テキストを更新','テキストを移動','キャンセル','プレビューをクリックしてテキストを配置します。','PDF プレビューを表示できませんでした。','PDF ページのプレビュー','25 MB 未満の PDF を選択してください。'],
  ko: ['텍스트 주석','페이지에 텍스트를 추가한 다음 메모를 선택하여 수정하거나 삭제하세요.','텍스트','페이지에 텍스트 배치','기본 위치에 추가','텍스트 업데이트','텍스트 이동','취소','미리보기를 클릭하여 텍스트를 배치하세요.','PDF 미리보기를 표시할 수 없습니다.','PDF 페이지 미리보기','25MB 미만의 PDF를 선택하세요.'],
  ru: ['Текстовые заметки','Добавьте текст на страницу, затем выберите заметку для изменения или удаления.','Текст','Разместить текст на странице','Добавить в исходную позицию','Обновить текст','Переместить текст','Отмена','Нажмите на предпросмотр, чтобы разместить текст.','Не удалось показать предпросмотр PDF.','Предпросмотр страницы PDF','Выберите PDF размером менее 25 МБ.'],
  it: ['Annotazioni di testo','Aggiungi testo alla pagina, poi seleziona una nota per modificarla o rimuoverla.','Testo','Posiziona testo sulla pagina','Aggiungi nella posizione predefinita','Aggiorna testo','Sposta testo','Annulla','Fai clic sull’anteprima per posizionare il testo.','Impossibile mostrare l’anteprima PDF.','Anteprima pagina PDF','Scegli un PDF inferiore a 25 MB.'],
  tr: ['Metin notları','Sayfaya metin ekleyin, ardından düzenlemek veya kaldırmak için bir not seçin.','Metin','Metni sayfaya yerleştir','Varsayılan konuma ekle','Metni güncelle','Metni taşı','İptal','Metni yerleştirmek için önizlemeye tıklayın.','PDF önizlemesi görüntülenemedi.','PDF sayfası önizlemesi','25 MB altında bir PDF seçin.'],
  id: ['Anotasi teks','Tambahkan teks ke halaman, lalu pilih catatan untuk mengedit atau menghapusnya.','Teks','Tempatkan teks di halaman','Tambahkan di posisi bawaan','Perbarui teks','Pindahkan teks','Batal','Klik pratinjau untuk menempatkan teks.','Pratinjau PDF tidak dapat ditampilkan.','Pratinjau halaman PDF','Pilih PDF di bawah 25 MB.'],
  bn: ['টেক্সট টীকা','পৃষ্ঠায় টেক্সট যোগ করুন, তারপর সম্পাদনা বা মুছতে একটি নোট বেছে নিন।','টেক্সট','পৃষ্ঠায় টেক্সট রাখুন','ডিফল্ট অবস্থানে যোগ করুন','টেক্সট আপডেট করুন','টেক্সট সরান','টেক্সট বসাতে প্রিভিউতে ক্লিক করুন।','PDF প্রিভিউ দেখানো যায়নি।','PDF পৃষ্ঠার প্রিভিউ','25 MB-এর ছোট একটি PDF বেছে নিন।'],
};

export function translateEditor(language: string, phrase: string): string | undefined {
  const index = phrases.indexOf(phrase as typeof phrases[number]);
  return index < 0 ? undefined : translations[language]?.[index];
}
