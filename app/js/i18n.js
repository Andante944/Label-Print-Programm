/* StickerPrint — локализация интерфейса (RU/EN) */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var STORAGE_KEY = 'stickerprint.lang';
  var EVENT_NAME = 'sp:lang';

  var MESSAGES = {
    /* --- Top bar / navigation ------------------------------------- */
    'nav.sections': { ru: 'Разделы', en: 'Sections' },
    'tab.design': { ru: 'Дизайн', en: 'Design' },
    'tab.print': { ru: 'Данные и печать', en: 'Data & Print' },
    'save.title': { ru: 'Состояние сохранения', en: 'Save status' },
    'status.ready': { ru: 'Готово', en: 'Ready' },
    'undo.title': { ru: 'Отменить (Ctrl+Z)', en: 'Undo (Ctrl+Z)' },
    'redo.title': { ru: 'Повторить (Ctrl+Y)', en: 'Redo (Ctrl+Y)' },
    'print.button': { ru: 'Печать', en: 'Print' },
    'lang.label': { ru: 'Язык', en: 'Language' },

    /* --- Templates rail ------------------------------------------- */
    'templates.title': { ru: 'Шаблоны', en: 'Templates' },
    'templates.new': { ru: 'Новый шаблон', en: 'New template' },
    'templates.open': { ru: 'Открыть…', en: 'Open…' },
    'templates.saveAs': { ru: 'Сохранить как…', en: 'Save as…' },
    'templates.dataFolder': { ru: 'Папка данных', en: 'Data folder' },

    /* --- Element palette / toolbar -------------------------------- */
    'tool.text': { ru: 'Текст', en: 'Text' },
    'tool.barcode': { ru: 'Штрихкод', en: 'Barcode' },
    'tool.qr': { ru: 'QR', en: 'QR' },
    'tool.image': { ru: 'Картинка', en: 'Image' },
    'tool.imageTitle': { ru: 'Логотип или картинка', en: 'Logo or image' },
    'tool.rect': { ru: 'Рамка', en: 'Frame' },
    'tool.ellipse': { ru: 'Овал', en: 'Oval' },
    'tool.line': { ru: 'Линия', en: 'Line' },
    'tool.table': { ru: 'Таблица', en: 'Table' },
    'tool.page': { ru: 'Страница', en: 'Page' },
    'tool.pageTitle': { ru: 'Размер этикетки, бумага, поля, колонки и строки', en: 'Label size, paper, margins, columns and rows' },
    'tool.rotateTitle': { ru: 'Повернуть вид на 90° (Ctrl+X). Печать не меняется', en: 'Rotate view by 90° (Ctrl+X). Printing is unchanged' },
    'tool.rotateLabel': { ru: 'Вид {angle}°', en: 'View {angle}°' },
    'design.grid': { ru: 'Сетка', en: 'Grid' },
    'design.snap': { ru: 'Привязка', en: 'Snap' },
    'design.zoom': { ru: 'Масштаб', en: 'Zoom' },
    'design.zoomFit': { ru: 'Вписать', en: 'Fit' },
    'design.mmTitle': { ru: 'Миллиметры', en: 'Millimetres' },
    'unit.mm': { ru: 'мм', en: 'mm' },

    /* --- Data / preview screen ------------------------------------ */
    'data.title': { ru: 'Данные', en: 'Data' },
    'data.subtitle': { ru: 'Заполните поля для каждой этикетки. Копии умножаются при печати.', en: 'Fill in the fields for each label. Copies are multiplied when printing.' },
    'data.export': { ru: 'Экспорт', en: 'Export' },
    'data.clear': { ru: 'Очистить', en: 'Clear' },
    'data.addRow': { ru: '+ Строка', en: '+ Row' },
    'data.sample': { ru: 'Пример', en: 'Sample' },
    'data.sampleTitle': { ru: 'Заполнить строку примером данных', en: 'Fill the row with sample data' },
    'data.counterFrom': { ru: 'Счётчик с', en: 'Counter from' },
    'data.counterPlaceholder': { ru: 'авто', en: 'auto' },
    'data.copies': { ru: 'Копии', en: 'Copies' },
    'data.untitled': { ru: '(без имени)', en: '(untitled)' },
    'data.skipped': { ru: 'пропуск', en: 'skipped' },
    'preview.title': { ru: 'Предпросмотр', en: 'Preview' },
    'preview.refresh': { ru: 'Обновить', en: 'Refresh' },

    /* --- Drop overlay ---------------------------------------------- */
    'drop.title': { ru: 'Отпустите файл', en: 'Drop the file' },
    'drop.subtitle': { ru: 'Поддерживаются .btw (BarTender), .sticker, .json, изображения (JPG/PNG) и PDF', en: 'Supported: .btw (BarTender), .sticker, .json, images (JPG/PNG) and PDF' },

    /* --- Generic buttons ------------------------------------------- */
    'btn.cancel': { ru: 'Отмена', en: 'Cancel' },
    'btn.close': { ru: 'Закрыть', en: 'Close' },
    'btn.apply': { ru: 'Применить', en: 'Apply' },
    'btn.save': { ru: 'Сохранить', en: 'Save' },
    'btn.create': { ru: 'Создать', en: 'Create' },
    'btn.delete': { ru: 'Удалить', en: 'Delete' },
    'btn.duplicate': { ru: 'Дублировать', en: 'Duplicate' },
    'btn.reset': { ru: 'Сбросить', en: 'Reset' },
    'btn.refresh': { ru: 'Обновить', en: 'Refresh' },
    'btn.continue': { ru: 'Продолжить', en: 'Continue' },
    'btn.understood': { ru: 'Понятно', en: 'Got it' },
    'btn.import': { ru: 'Импортировать', en: 'Import' },
    'btn.testOne': { ru: 'Тест 1 шт.', en: 'Test 1 label' },
    'btn.pdfCheck': { ru: 'PDF-проверка', en: 'PDF check' },
    'btn.openDesign': { ru: 'Открыть дизайн', en: 'Open design' },

    /* --- Template dialogs ------------------------------------------ */
    'tpl.newTitle': { ru: 'Новый шаблон', en: 'New template' },
    'tpl.renameTitle': { ru: 'Переименовать шаблон', en: 'Rename template' },
    'tpl.deleteTitle': { ru: 'Удалить шаблон?', en: 'Delete template?' },
    'tpl.name': { ru: 'Название', en: 'Name' },
    'tpl.size': { ru: 'Размер', en: 'Size' },
    'tpl.widthMm': { ru: 'Ширина, мм', en: 'Width, mm' },
    'tpl.heightMm': { ru: 'Высота, мм', en: 'Height, mm' },
    'tpl.sizeMeta': { ru: '{w} × {h} мм · {mode}', en: '{w} × {h} mm · {mode}' },
    'tpl.modeSheet': { ru: 'лист', en: 'sheet' },
    'tpl.modeThermal': { ru: 'термо', en: 'thermal' },
    'tpl.starterHint': { ru: 'Стартовая раскладка создастся автоматически: название, цена, штрихкод. Всё можно изменить.', en: 'A starter layout will be created automatically: name, price, barcode. Everything can be changed.' },
    'btw.textsFromFile': { ru: 'Текстовые строки из файла ({n})', en: 'Text strings from the file ({n})' },

    /* --- Designer info --------------------------------------------- */
    'designer.infoSize': { ru: '{w} × {h} мм', en: '{w} × {h} mm' },
    'designer.viewShort': { ru: 'вид {angle}°', en: 'view {angle}°' },
    'designer.modeSheet': { ru: 'печать на A4-листе', en: 'A4 sheet printing' },
    'designer.modeThermal': { ru: 'термопечать (рулон)', en: 'thermal printing (roll)' },
    'designer.elements': { ru: '{n} эл.', en: '{n} items' },
    'designer.size': { ru: '{w} × {h} мм', en: '{w} × {h} mm' },
    'designer.selectedCount': { ru: 'Выбрано: {n}', en: '{n} selected' },
    'barcode.offsetX': { ru: 'Сдвиг цифр X', en: 'Digits offset X' },
    'barcode.offsetY': { ru: 'Сдвиг цифр Y', en: 'Digits offset Y' },
    'barcode.spacing': { ru: 'Расстояние между цифрами', en: 'Digit spacing' },
    'barcode.generateEan': { ru: 'Сгенерировать EAN-13', en: 'Generate EAN-13' },
    'barcode.generated': { ru: 'Сгенерирован EAN-13: {value}', en: 'Generated EAN-13: {value}' },

    /* --- Table formats --------------------------------------------- */
    'format.text': { ru: 'текст', en: 'text' },
    'format.number': { ru: 'число', en: 'number' },
    'format.price': { ru: 'цена', en: 'price' },
    'format.date': { ru: 'дата', en: 'date' },
    'table.defaultParam': { ru: 'Параметр', en: 'Parameter' },
    'table.defaultValue': { ru: 'Значение', en: 'Value' },
    'table.defaultItem': { ru: 'Товар', en: 'Item' },
    'table.defaultPrice': { ru: 'Цена', en: 'Price' },
    'table.dragHint': {
      ru: 'Перетащите линии внутри таблицы на холсте, чтобы изменить ширину колонок и высоту строк.',
      en: 'Drag the inner lines of the table on the canvas to change column widths and row heights.'
    },
    'table.editorHint': {
      ru: 'Ширину колонок и высоту строк можно менять, перетаскивая линии на холсте.',
      en: 'Column widths and row heights can be changed by dragging the lines on the canvas.'
    },
    'table.even': { ru: 'Равномерно', en: 'Even out' },
    'table.evenHint': { ru: 'Сделать все колонки и строки одинакового размера', en: 'Make all columns and rows the same size' },
    'table.headerFill': { ru: 'Фон заголовка', en: 'Header background' },
    'table.gripCol': { ru: 'Ширина колонки', en: 'Column width' },
    'table.gripRow': { ru: 'Высота строки', en: 'Row height' },
    'layers.stackHint': {
      ru: 'Наложенные блоки: Alt + клик на холсте выбирает следующий блок в стопке.',
      en: 'Overlapping elements: Alt + click on the canvas selects the next element in the stack.'
    },

    /* --- Print screen ---------------------------------------------- */
    'print.labelsPages': { ru: '{labels} · {pages}', en: '{labels} · {pages}' },
    'print.labelsCount': { ru: '{n} {word}', en: '{n} {word}' },
    'print.series': { ru: 'Серия', en: 'Series' },
    'print.template': { ru: 'Шаблон', en: 'Template' },
    'print.noPrinters': { ru: 'Нет доступных принтеров', en: 'No printers available' },
    'print.noPrintersFound': { ru: 'Принтеры не найдены', en: 'No printers found' },
    'print.driverOpenFailed': { ru: 'Не удалось открыть настройки драйвера', en: 'Could not open driver settings' },
    'print.settingsOpenError': { ru: 'Не удалось открыть настройки: {message}', en: 'Could not open settings: {message}' },
    'print.selectPrinterRight': { ru: 'Сначала выберите принтер в списке справа.', en: 'Select a printer in the list on the right first.' },
    'print.desktopOnly': { ru: 'Печать доступна только в настольном приложении StickerPrint.', en: 'Printing is available only in the StickerPrint desktop app.' },
    'print.testSentToast': { ru: 'Тестовая этикетка отправлена на печать', en: 'Test label sent to print' },
    'print.pdfSaveFailed': { ru: 'Не удалось сохранить PDF', en: 'Could not save PDF' },
    'print.pdfCheckSaved': { ru: 'PDF-проверка сохранена: {path}', en: 'PDF check saved: {path}' },
    'print.pdfSaved': { ru: 'PDF сохранён: {path}', en: 'PDF saved: {path}' },
    'print.thermalRoll': { ru: 'Термо (рулон)', en: 'Thermal (roll)' },
    'print.thermal': { ru: 'Термопечать', en: 'Thermal printing' },
    'print.transfer': { ru: 'Термотрансфер', en: 'Thermal transfer' },
    'print.serialMeta': { ru: '{values} знач. × {copies} копий', en: '{values} values × {copies} copies' },
    'print.thermalFits': { ru: 'В рулон {roll} мм помещается <b>{cols}</b> в ряд. Шаг: {step} мм.', en: '<b>{cols}</b> across fit in a {roll} mm roll. Step: {step} mm.' },
    'print.thermalTooMany': { ru: 'Запрошено {requested} — не помещается.', en: '{requested} requested — does not fit.' },
    'print.sheetCaption': { ru: 'Лист 1 из {pages} · {summary}', en: 'Sheet 1 of {pages} · {summary}' },
    'print.moreSheets': { ru: 'Ещё {n} {word} будет напечатано', en: '{n} more {word} will be printed' },
    'print.moreLabels': { ru: '… и ещё {n} {word}', en: '… and {n} more {word}' },
    'print.sentCount': { ru: 'Отправлено на печать: {n} {word}', en: 'Sent to print: {n} {word}' },
    'print.sendingLabel': { ru: 'Отправка 1 этикетки на «{printer}»…', en: 'Sending 1 label to “{printer}”…' },
    'print.testSent': { ru: 'Готово: тестовая этикетка отправлена на «{printer}».', en: 'Done: test label sent to “{printer}”.' },
    'print.foundPrinters': { ru: 'Принтеров найдено: {n}', en: 'Printers found: {n}' },
    'print.defaultPrinter': { ru: ' (по умолчанию)', en: ' (default)' },
    'print.printerMissing': { ru: '{name} — не найден', en: '{name} — not found' },
    'print.checkLabelCount': { ru: '{n} {word}', en: '{n} {word}' },
    'print.openingDriver': { ru: 'Открываю настройки драйвера «{printer}»', en: 'Opening driver settings for “{printer}”' },

    /* --- Page setup ------------------------------------------------ */
    'pageSetup.title': { ru: 'Настройка страницы', en: 'Page setup' },
    'pageSetup.open': { ru: 'Настройка страницы…', en: 'Page setup…' },
    'pageSetup.applied': { ru: 'Настройки страницы применены', en: 'Page settings applied' },
    'pageSetup.summaryPage': { ru: 'Страница: <strong>{w} × {h} мм</strong>', en: 'Page: <strong>{w} × {h} mm</strong>' },
    'pageSetup.summaryAcross': { ru: 'В ряд: <strong>{cols}</strong> × {w} мм, зазор {gap} мм, шаг {step} мм', en: 'Across: <strong>{cols}</strong> × {w} mm, gap {gap} mm, step {step} mm' },
    'pageSetup.summaryGap': { ru: 'Зазор по длине: {gap} мм', en: 'Length gap: {gap} mm' },
    'pageSetup.hintMoreAcross': { ru: 'Подсказка: для 2/3 в ряд увеличьте «Колонок в ряд» и ширину рулона.', en: 'Hint: for 2/3 across, increase “Columns across” and the roll width.' },
    'pageSetup.warnRoll': { ru: 'В рулон {roll} мм помещается {fits} в ряд; запрошено {requested}. Ограничение драйвера/ширины рулона.', en: '{fits} across fit in a {roll} mm roll; {requested} requested. Driver/roll width limit.' },
    'pageSetup.summaryGrid': { ru: 'Сетка: <strong>{cols} × {rows} = {perPage} шт. на лист</strong>', en: 'Grid: <strong>{cols} × {rows} = {perPage} per sheet</strong>' },
    'pageSetup.summaryLabel': { ru: 'Этикетка: {w} × {h} мм', en: 'Label: {w} × {h} mm' },
    'pageSetup.summaryMargins': { ru: 'Поля: слева {left} · справа {right} · сверху {top} · снизу {bottom} мм', en: 'Margins: left {left} · right {right} · top {top} · bottom {bottom} mm' },
    'pageSetup.warnFit': { ru: 'Этикетка не помещается в область листа: доступно {w} × {h} мм.', en: 'The label does not fit the sheet area: {w} × {h} mm available.' },
    'pageSetup.warnCols': { ru: 'Запрошено колонок: {requested}, помещается: {fits}.', en: 'Columns requested: {requested}, fits: {fits}.' },
    'pageSetup.warnRows': { ru: 'Запрошено строк: {requested}, помещается: {fits}.', en: 'Rows requested: {requested}, fits: {fits}.' },
    'pageSetup.warnSkip': { ru: 'Пропуск ячеек больше, чем ячеек на листе ({perPage}).', en: 'Cell skip is greater than the cells on the sheet ({perPage}).' },

    /* --- Updates --------------------------------------------------- */
    'updates.available': { ru: 'Доступна версия {latest} (сейчас {current}).', en: 'Version {latest} is available (current: {current}).' },
    'updates.lastCheck': { ru: 'Последняя проверка', en: 'Last check' },
    'updates.latest': { ru: 'Установлена последняя версия: {version}.', en: 'The latest version is installed: {version}.' },
    'updates.size': { ru: 'Размер: {size}', en: 'Size: {size}' },
    'updates.clickInstall': { ru: 'Нажмите «Обновить».', en: 'Click “Update”.' },
    'updates.update': { ru: 'Обновить', en: 'Update' },
    'updates.pressUpdate': { ru: 'Нажмите «Обновить» — программа сама проверит, скачает и установит новую версию.', en: 'Click “Update” — the app checks, downloads and installs the new version by itself.' },
    'updates.downloadPercent': { ru: 'Скачивание обновления: {percent}%', en: 'Downloading update: {percent}%' },
    'updates.confirmFile': { ru: 'Будет запущен «{name}». Приложение закроется и перезапустится.', en: '“{name}” will be launched. The app will close and restart.' },
    'updates.install': { ru: 'Установить', en: 'Install' },
    'updates.sourcePlaceholder': { ru: '\\\\server\\share\\StickerPrint\\updates.json или https://сайт/updates.json', en: '\\\\server\\share\\StickerPrint\\updates.json or https://example.com/updates.json' },
    'updates.availableTitle': { ru: 'Доступно обновление {version}', en: 'Update available: {version}' },

    /* --- Print check ----------------------------------------------- */
    'check.title': { ru: 'Проверка настроек печати', en: 'Print settings check' },
    'check.printer': { ru: 'Принтер', en: 'Printer' },
    'check.mode': { ru: 'Режим', en: 'Mode' },
    'check.method': { ru: 'Метод', en: 'Method' },
    'check.page': { ru: 'Страница', en: 'Page' },
    'check.across': { ru: 'В ряд', en: 'Across' },
    'check.gap': { ru: 'Зазор', en: 'Gap' },
    'check.layout': { ru: 'Раскладка', en: 'Layout' },
    'check.inTable': { ru: 'В таблице', en: 'In table' },
    'check.offset': { ru: 'Смещение', en: 'Offset' },
    'check.driver': { ru: 'Драйвер', en: 'Driver' },
    'check.found': { ru: ' — найден', en: ' — found' },
    'check.missing': { ru: ' — нет в системе', en: ' — not installed' },
    'check.notSelected': { ru: '<b>не выбран</b>', en: '<b>not selected</b>' },
    'check.driverHint': { ru: 'A4, поля 0, масштаб 100%', en: 'A4, 0 margins, 100% scale' },
    'check.driverHintThermal': { ru: '{w} × {h} мм, поля 0, масштаб 100%', en: '{w} × {h} mm, 0 margins, 100% scale' },
    'check.acrossValue': { ru: '{cols} из {requested} (рулон {roll} мм)', en: '{cols} of {requested} (roll {roll} mm)' },
    'check.gapValue': { ru: '{gap} мм', en: '{gap} mm' },
    'check.offsetValue': { ru: 'X {x} мм, Y {y} мм', en: 'X {x} mm, Y {y} mm' },
    'check.driverUnknown': { ru: 'формат бумаги и масштаб не видны программе — проверьте в настройках драйвера', en: 'paper format and scale are not visible to the app — check the driver settings' },
    'check.whatToCheck': { ru: 'Что проверить:', en: 'What to check:' },
    'check.driverWhat': { ru: 'Что должно быть в драйвере Windows:', en: 'What the Windows driver should have:' },
    'check.driverNative': { ru: ', родной драйвер принтера, без «вписать в страницу».', en: ', the printer native driver, without “fit to page”.' },
    'check.demoHint': { ru: '«Тест 1 шт.» отправит одну этикетку с демо-данными без диалога. «PDF-проверка» позволит посмотреть макет, не расходуя бумагу.', en: '“Test 1 label” sends one label with demo data without a dialog. “PDF check” lets you inspect the layout without using paper.' },
    'check.pageSheet': { ru: '{w} × {h} мм (лист)', en: '{w} × {h} mm (sheet)' },
    'check.pageLabel': { ru: '{w} × {h} мм (этикетка {lw} × {lh}, зазор {gap})', en: '{w} × {h} mm (label {lw} × {lh}, gap {gap})' },

    /* --- Store statuses / validation ------------------------------- */
    'store.noTemplate': { ru: 'Нет активного шаблона', en: 'No active template' },
    'store.noRows': { ru: 'Добавьте хотя бы одну строку и укажите количество копий', en: 'Add at least one row and specify the number of copies' },
    'store.tooManyShort': { ru: 'Слишком много этикеток за один раз: {n}. Уменьшите серию или копии.', en: 'Too many labels at once: {n}. Reduce the series or copies.' },
    'store.tooManyLong': { ru: 'Слишком много этикеток за один раз: {n}. Разделите печать на части до 2000.', en: 'Too many labels at once: {n}. Split printing into parts of up to 2000.' },
    'store.noLabels': { ru: 'Нет этикеток для печати', en: 'No labels to print' },
    'store.noData': { ru: 'Нет данных для печати.', en: 'No data to print.' },
    'store.noPrinter': { ru: 'Не выбран принтер.', en: 'No printer selected.' },
    'store.noVisible': { ru: 'В шаблоне нет видимых элементов.', en: 'The template has no visible elements.' },
    'store.serialPlaceholder': { ru: 'У штрихкода включена серия, но в значении нет {{serial}}. Добавьте поле в значение штрихкода.', en: 'The barcode has a series enabled, but the value has no {{serial}}. Add the field to the barcode value.' },
    'store.serialEmpty': { ru: 'Серия штрихкода пустая: проверьте поля «От», «До» и «Шаг».', en: 'The barcode series is empty: check the “From”, “To” and “Step” fields.' },
    'store.barcodeProblem': { ru: 'Штрихкод {format} («{value}»): {error}.', en: 'Barcode {format} (“{value}”): {error}.' },
    'store.emptyValue': { ru: 'пусто', en: 'empty' },
    'store.labelTooBig': { ru: 'Этикетка {w} × {h} мм не помещается в область листа {aw} × {ah} мм. Уменьшите поля листа или размер этикетки.', en: 'Label {w} × {h} mm does not fit the {aw} × {ah} mm sheet area. Reduce the sheet margins or the label size.' },
    'store.saveError': { ru: 'Ошибка сохранения: {message}', en: 'Save error: {message}' },
    'store.settingsSaveError': { ru: 'Ошибка сохранения настроек: {message}', en: 'Settings save error: {message}' },
    'store.localSaveError': { ru: 'Не удалось сохранить локально: {message}', en: 'Could not save locally: {message}' },
    'store.badFile': { ru: 'Файл не похож на шаблон стикера', en: 'The file does not look like a sticker template' },

    /* --- Inspector section titles --------------------------------- */
    'insp.template': { ru: 'Шаблон', en: 'Template' },
    'insp.dataFields': { ru: 'Поля данных', en: 'Data fields' },
    'insp.counter': { ru: 'Счётчик', en: 'Counter' },
    'insp.sheet': { ru: 'Лист A4', en: 'A4 sheet' },
    'insp.print': { ru: 'Печать', en: 'Print' },
    'insp.layers': { ru: 'Слои', en: 'Layers' },
    'insp.element': { ru: 'Элемент', en: 'Element' },
    'insp.position': { ru: 'Положение', en: 'Position' },
    'insp.text': { ru: 'Текст', en: 'Text' },
    'insp.barcode': { ru: 'Штрихкод', en: 'Barcode' },
    'insp.serial': { ru: 'Серия номеров', en: 'Number series' },
    'insp.table': { ru: 'Таблица', en: 'Table' },
    'insp.qr': { ru: 'QR-код', en: 'QR code' },
    'insp.image': { ru: 'Изображение', en: 'Image' },
    'insp.oval': { ru: 'Овал', en: 'Oval' },
    'insp.rect': { ru: 'Прямоугольник', en: 'Rectangle' },
    'insp.line': { ru: 'Линия', en: 'Line' },
    'insp.lineHint': { ru: 'Толщина линии — это высота элемента (сейчас {h} мм). Меняйте её полем «Высота» или ручкой на холсте.', en: 'Line thickness is the element height (currently {h} mm). Change it with the “Height” field or the handle on the canvas.' },
    'unit.mb': { ru: 'МБ', en: 'MB' },
    'layout.summary': { ru: '{cols} × {rows} = {perPage} шт. на лист', en: '{cols} × {rows} = {perPage} per sheet' },

    /* --- Render errors --------------------------------------------- */
    'render.noBarcodeLib': { ru: 'Библиотека штрихкодов не загружена', en: 'Barcode library not loaded' },
    'render.noQrLib': { ru: 'Библиотека QR не загружена', en: 'QR library not loaded' },
    'render.qrFailed': { ru: 'Не удалось построить QR', en: 'Could not generate QR' },
    'render.noData': { ru: 'нет данных', en: 'no data' },
    'render.error': { ru: 'ошибка: {message}', en: 'error: {message}' }
  };

  /* ------------------------------------------------------------------ */
  /* Legacy source-string dictionary (for dynamically built HTML/text)   */
  /* ------------------------------------------------------------------ */

  var EXTRA = {
    /* Templates / files */
    '— из BarTender': '— from BarTender',
    'Дублировать': 'Duplicate',
    'Удалить': 'Delete',
    'Шаблон продублирован': 'Template duplicated',
    'Шаблон удалён': 'Template deleted',
    'Удалить шаблон?': 'Delete template?',
    'Не удалось открыть файл': 'Could not open the file',
    'Открытие файлов доступно в приложении StickerPrint': 'Opening files is available in the StickerPrint desktop app',
    'Папка данных доступна в приложении StickerPrint': 'The data folder is available in the StickerPrint desktop app',
    'В этом .btw текстовые строки не найдены': 'No text strings found in this .btw file',
    'Не удалось скопировать. Выделите текст в списке вручную.': 'Could not copy. Select the text in the list manually.',
    'Текст сохранён': 'Text saved',
    'Не удалось сохранить текст': 'Could not save the text',
    'Не удалось сохранить': 'Could not save',
    'Шаблон сохранён в .sticker': 'Template saved as .sticker',
    'Превью этикетки из BarTender': 'Label preview from BarTender',
    'Превью внутри файла не найдено — можно создать пустой шаблон нужного размера и повторить дизайн вручную.': 'No preview found inside the file — you can create an empty template of the required size and recreate the design manually.',
    'Текстовые строки в этом .btw не найдены — остаётся превью-подложка.': 'No text strings found in this .btw — only the preview background remains.',
    'Подложка кладётся на фон с прозрачностью 40%. Её можно скрыть или удалить в разделе «Слои».': 'The background is placed at 40% opacity. You can hide or delete it in the “Layers” section.',
    'Открыть файл BarTender': 'Open BarTender file',
    'Открыть папку': 'Open folder',
    'Скопировать текст': 'Copy text',
    'Сохранить TXT': 'Save TXT',
    'Только посмотреть': 'View only',
    'Создать шаблон с подложкой': 'Create template with background',
    'Создан шаблон с подложкой. Обведите элементы заново и сохраните как .sticker.': 'Template with background created. Trace the elements again and save as .sticker.',
    'Создан пустой шаблон. Разместите элементы и сохраните как .sticker.': 'Empty template created. Place elements and save as .sticker.',
    'Выделите нужное и скопируйте, или используйте «Скопировать текст» / «Сохранить TXT».': 'Select what you need and copy it, or use “Copy text” / “Save TXT”.',
    'Мы извлекли картинку-превью. Создайте шаблон с подложкой, обведите элементы заново и сохраните в .sticker — дальше редактирование и печать идут без BarTender.': 'We extracted the preview image. Create a template with the background, trace the elements again and save it as .sticker — after that, editing and printing work without BarTender.',
    'Создайте шаблон нужного размера и повторите дизайн вручную. Сохранять будем в .sticker.': 'Create a template of the required size and recreate the design manually. It will be saved as .sticker.',
    'Текстовые строки из файла (': 'Text strings from the file (',
    '— файл BarTender. Формат закрытый: объекты (текст, штрихкоды, привязки к данным) нельзя импортировать как элементы.': '— BarTender file. The format is closed: objects (text, barcodes, data bindings) cannot be imported as elements.',
    'Создайте шаблон нужного размера и повторите дизайн вручную. Сохранять будем в': 'Create a template of the required size and recreate the design manually. It will be saved as',

    /* Data table / CSV */
    'Копии': 'Copies',
    'Дублировать строку': 'Duplicate row',
    'Удалить строку': 'Delete row',
    'Строк:': 'Rows:',
    'Копий:': 'Copies:',
    'Полей:': 'Fields:',
    'текст': 'text',
    'число': 'number',
    'цена': 'price',
    'дата': 'date',
    'Импорт из CSV': 'Import from CSV',
    'Выбрать файл…': 'Choose file…',
    'Не удалось распознать данные.': 'Could not recognise the data.',
    '(без имени)': '(untitled)',
    '— пропуск': '— skipped',
    'Вставьте CSV с данными': 'Paste CSV data',
    'Очистить данные?': 'Clear data?',
    'Все строки таблицы будут удалены. Шаблон и его поля останутся.': 'All table rows will be deleted. The template and its fields will remain.',
    'Таблица очищена': 'Table cleared',
    'Строка продублирована': 'Row duplicated',
    'Строка заполнена примером — проверьте данные перед печатью': 'Row filled with sample data — check the data before printing',
    'CSV сохранён': 'CSV saved',
    'или вставьте CSV в поле ниже. Разделитель —': 'or paste CSV into the field below. Separator —',
    'или табуляция. Текущие строки будут заменены.': 'or tab. Current rows will be replaced.',
    'Строк в файле:': 'Rows in file:',

    /* Designer / toolbar */
    'Вид': 'View',
    'Вид 0°': 'View 0°',
    'эл.': 'items',
    'лист': 'sheet',
    'лист A4': 'A4 sheet',
    'термо': 'thermal',
    'Вписать': 'Fit',

    /* Inspector common */
    'Ширина': 'Width',
    'Высота': 'Height',
    'Размер': 'Size',
    'Положение': 'Position',
    'Поворот': 'Rotation',
    'Прозрачность': 'Opacity',
    'Содержимое': 'Content',
    'Поля данных': 'Data fields',
    'Поля для вставки': 'Fields to insert',
    '+ Поле': '+ Field',
    'Начало': 'Start',
    'Шаг': 'Step',
    'Дополнять': 'Pad',
    'цифр': 'digits',
    'Префикс': 'Prefix',
    'Суффикс': 'Suffix',
    'Лист A4': 'A4 sheet',
    'Бумага, Ш': 'Paper, W',
    'Бумага, В': 'Paper, H',
    'Поле верх': 'Top margin',
    'Поле низ': 'Bottom margin',
    'Поле лево': 'Left margin',
    'Поле право': 'Right margin',
    'Зазор X': 'Gap X',
    'Зазор Y': 'Gap Y',
    'Колонок': 'Columns',
    'Строк': 'Rows',
    'Пропуск': 'Skip',
    'Режим': 'Mode',
    'Термо': 'Thermal',
    'Смещение X': 'Offset X',
    'Смещение Y': 'Offset Y',
    'Перейти к печати': 'Go to print',
    'Слои': 'Layers',
    'Пока нет элементов.': 'No elements yet.',
    'Показать': 'Show',
    'Скрыть': 'Hide',
    'Сохранить…': 'Save…',
    'Удалить поле': 'Delete field',
    'суффикс': 'suffix',
    'термо, по одной': 'thermal, one at a time',
    'Цена': 'Price',
    'Число': 'Number',
    'Дата': 'Date',
    'Этикетка': 'Label',
    'Сверху': 'Top',
    'Снизу': 'Bottom',
    'Страница:': 'Page:',
    'В ряд:': 'Across:',
    'Сетка:': 'Grid:',
    'Этикетка:': 'Label:',
    'Нет шаблонов. Создайте первый.': 'No templates yet. Create the first one.',
    '. В ячейках работают поля': '. Fields work in cells:',
    'Верхний элемент в списке печатается поверх остальных.': 'The top element in the list is printed above the others.',
    'Выше': 'Up',
    'Ниже': 'Down',
    '↑ Выше': '↑ Up',
    '↓ Ниже': '↓ Down',
    'Двойной клик по элементу на холсте — быстро перейти к редактированию.': 'Double-click an element on the canvas to jump to editing.',
    'Жирный (выделенный фрагмент)': 'Bold (selected fragment)',
    'Курсив': 'Italic',
    'Подчёркнутый': 'Underline',
    'Цвет выделенного текста': 'Selected text colour',
    'Убрать форматирование с выделения': 'Remove formatting from selection',
    'Развернуть редактор': 'Expand editor',
    'Выделите слова мышью и нажмите B / I / U или выберите цвет — изменится только выделение.': 'Select words with the mouse and press B / I / U or choose a colour — only the selection changes.',
    'Поля для вставки': 'Fields to insert',
    'Шрифт': 'Font',
    'Гарнитура': 'Typeface',
    'Весь блок': 'Whole block',
    'Сделать весь текст жирным': 'Make all text bold',
    'Сделать весь текст курсивом': 'Make all text italic',
    'Подчеркнуть весь текст': 'Underline all text',
    'Весь текст заглавными': 'All text uppercase',
    'По ширине': 'Horizontal',
    'Слева': 'Left',
    'По центру рамки': 'Center in frame',
    'Центр': 'Center',
    'Справа': 'Right',
    'Прижать текст к левому краю рамки': 'Align text to the left edge of the frame',
    'Прижать текст к правому краю рамки': 'Align text to the right edge of the frame',
    'По высоте': 'Vertical',
    'Верх': 'Top',
    'Низ': 'Bottom',
    'Цвет блока': 'Block colour',
    'Межстроч.': 'Line spacing',
    'Трекинг': 'Tracking',
    'Переносить текст': 'Wrap text',
    'Пустое значение': 'Empty value',
    'Формат': 'Format',
    'Подпись': 'Caption',
    'Показывать текст': 'Show text',
    'Размер текст': 'Text size',
    'Цвет': 'Colour',
    'Фон': 'Background',
    'Печатать серию': 'Print series',
    'От': 'From',
    'До': 'To',
    'Копий на значение': 'Copies per value',
    'Дополнять нулями': 'Pad with zeros',
    'Редактировать таблицу…': 'Edit table…',
    'Отступ': 'Padding',
    'Цвет текста': 'Text colour',
    'Заголовок в первой строке': 'Header in first row',
    'Жирный заголовок': 'Bold header',
    'Фон заголовка': 'Header background',
    'Фон ячеек': 'Cell background',
    'Границы': 'Borders',
    'Цвет границ': 'Border colour',
    'Толщина': 'Thickness',
    'Файл не выбран. Подойдёт PNG, JPG или SVG.': 'No file selected. PNG, JPG or SVG will work.',
    'Заменить': 'Replace',
    'Загрузить': 'Upload',
    'Убрать': 'Remove',
    'Вписать целиком': 'Fit entirely',
    'Заполнить с обрезкой': 'Fill and crop',
    'Растянуть': 'Stretch',
    'Логотип хранится внутри шаблона. Рекомендуется PNG с прозрачным фоном.': 'The logo is stored inside the template. PNG with a transparent background is recommended.',
    'Прямоугольник': 'Rectangle',
    'Заливка': 'Fill',
    'Цвет заливки': 'Fill colour',
    'Обводка': 'Stroke',
    'Радиус': 'Radius',
    'Коррекция': 'Correction',
    'Скопировано': 'Copied',
    'Изображение добавлено': 'Image added',
    'Изображение добавлено и уменьшено': 'Image added and resized',
    'Не удалось прочитать изображение': 'Could not read the image',
    'Файл больше 8 МБ — выберите изображение меньше.': 'The file is larger than 8 MB — choose a smaller image.',
    'Цвет вводится как #RRGGBB': 'Colour must be entered as #RRGGBB',
    'Удалить колонку': 'Delete column',
    'Редактор таблицы': 'Table editor',
    '+ Колонка': '+ Column',
    '+ Строка': '+ Row',
    'Таблица обновлена': 'Table updated',
    'Применить': 'Apply',
    'Отмена': 'Cancel',
    'QR строится корректно.': 'QR code is generated correctly.',
    'EAN-13: 12–13 цифр. UPC-A: 11–12 цифр. Code 128: любые символы.': 'EAN-13: 12–13 digits. UPC-A: 11–12 digits. Code 128: any characters.',
    'Неизвестные поля:': 'Unknown fields:',
    '— они напечатаются пустыми.': '— they will be printed empty.',
    'для Code 128 нужны латинские символы и цифры без спецзнаков': 'Code 128 requires Latin characters and digits without special characters',
    'для Code 39 допустимы цифры, латиница и символы - . $ / + %': 'Code 39 allows digits, Latin letters and the symbols - . $ / + %',
    'для EAN-13 нужно 12 или 13 цифр': 'EAN-13 requires 12 or 13 digits',
    'для UPC-A нужно 11 или 12 цифр': 'UPC-A requires 11 or 12 digits',
    'значение не подходит для выбранного формата': 'the value is not valid for the selected format',
    'Не удалось построить QR': 'Could not generate QR',
    'ошибка:': 'error:',
    'Добавьте поля, чтобы заполнять их в таблице данных.': 'Add fields to fill them in the data table.',
    'Счётчик': 'Counter',
    'Шаблон': 'Template',
    'Элемент': 'Element',
    'Значение': 'Value',
    'Текст': 'Text',
    'Штрихкод': 'Barcode',
    'QR-код': 'QR code',
    'Изображение': 'Image',
    'Овал': 'Oval',
    'Линия': 'Line',
    'Таблица': 'Table',

    /* Print screen */
    'Рулон, одна этикетка на страницу': 'Roll, one label per page',
    'Сетка наклеек на листе': 'Label grid on a sheet',
    'Нет доступных принтеров': 'No printers available',
    'не выбран': 'not selected',
    '— найден': '— found',
    '— не найден': '— not found',
    '— нет в системе': '— not installed',
    'Обновить список принтеров': 'Refresh printer list',
    'Проверка печати': 'Print check',
    'Настройки драйвера': 'Driver settings',
    'Настройки драйвера…': 'Driver settings…',
    'Принтеры не найдены. Установите принтер в Windows и нажмите обновить.': 'No printers found. Install a printer in Windows and click refresh.',
    'Печать доступна в настольном приложении StickerPrint. В браузере список принтеров недоступен.': 'Printing is available in the StickerPrint desktop app. The printer list is not available in a browser.',
    'Раскладка листа': 'Sheet layout',
    '2 ряда': '2 rows',
    '3 ряда': '3 rows',
    'Авто': 'Auto',
    'Колонок (0 авто)': 'Columns (0 = auto)',
    'Строк (0 авто)': 'Rows (0 = auto)',
    'Пропуск ячеек': 'Skip cells',
    'Поле верх/низ': 'Top/bottom margin',
    'Поле лево/право': 'Left/right margin',
    'Зазор X / Y': 'Gap X / Y',
    'Бумага': 'Paper',
    'Смещение печати': 'Print offset',
    'X, мм': 'X, mm',
    'Y, мм': 'Y, mm',
    'Корректировка, если принтер сдвигает этикетку. Для A4 обычно 0.': 'Adjustment if the printer shifts the label. Usually 0 for A4.',
    'Режим печати': 'Print mode',
    '2 ряда (A4)': '2 rows (A4)',
    '3 ряда (A4)': '3 rows (A4)',
    '2/3 ряда — это раскладка на листе A4. Для термо-рулона одна этикетка на страницу.': '2/3 rows is an A4 sheet layout. For thermal rolls, one label per page.',
    'Принтер': 'Printer',
    'Параметры': 'Parameters',
    'Всего этикеток': 'Total labels',
    'Копий задания': 'Job copies',
    'Серия': 'Series',
    'Термопечать': 'Thermal printing',
    'Термопечать (прямая)': 'Direct thermal',
    'Термотрансфер': 'Thermal transfer',
    '1 в ряд': '1 across',
    '2 в ряд': '2 across',
    '3 в ряд': '3 across',
    'Ширина рулона': 'Roll width',
    'Колонок в ряд': 'Columns across',
    'Зазор по ширине': 'Width gap',
    'Зазор по длине': 'Length gap',
    'Метод печати и зазоры должны совпадать с драйвером.': 'The print method and gaps must match the driver.',
    'Сохранить PDF': 'Save PDF',
    'Отправка задания…': 'Sending job…',
    'Нет данных для печати': 'No data to print',
    'Заполните таблицу и укажите количество копий. Или нажмите «Пример» внизу таблицы.': 'Fill in the table and specify the number of copies. Or click “Sample” at the bottom of the table.',
    'Нет этикеток': 'No labels',
    'Принтеры не найдены': 'No printers found',
    'Сначала выберите принтер в списке': 'Select a printer from the list first',
    'Настройки драйвера открываются в приложении StickerPrint': 'Driver settings open in the StickerPrint desktop app',
    'Не удалось открыть настройки драйвера': 'Could not open driver settings',
    'Проверка настроек печати': 'Print settings check',
    'В таблице': 'In table',
    'Метод': 'Method',
    'Раскладка': 'Layout',
    'Драйвер': 'Driver',
    'PDF-проверка': 'PDF check',
    'Тест 1 шт.': 'Test 1 label',
    'Сначала выберите принтер в списке справа.': 'Select a printer in the list on the right first.',
    'Печать доступна только в настольном приложении StickerPrint.': 'Printing is available only in the StickerPrint desktop app.',
    'Тестовая этикетка отправлена на печать': 'Test label sent to print',
    'Сохранение PDF доступно в приложении StickerPrint': 'Saving PDF is available in the StickerPrint desktop app',
    'Не удалось сохранить PDF': 'Could not save PDF',
    'Нельзя отправить на печать': 'Cannot send to print',
    'Исправьте следующее:': 'Fix the following:',
    'Принтер вернул ошибку:': 'The printer returned an error:',
    'Принтер вернул ошибку': 'The printer returned an error',
    'Что проверить:': 'What to check:',
    'Принтер включён, подключён и не в паузе.': 'The printer is on, connected and not paused.',
    'Для термопринтеров нужен родной драйвер (Zebra, TSC, Xprinter), а не универсальный.': 'Thermal printers need a native driver (Zebra, TSC, Xprinter), not a generic one.',
    'Масштаб печати — 100%, без «вписать в страницу».': 'Print scale is 100%, without “fit to page”.',
    'Ошибка печати': 'Print error',
    'Печать в приложении': 'Printing in the app',
    'Печать работает в настольном приложении StickerPrint. Запустите': 'Printing works in the StickerPrint desktop app. Launch',
    '(start.bat или установленное приложение) и повторите.': ' (start.bat or the installed app) and try again.',
    'Неизвестная ошибка': 'Unknown error',
    'PDF в приложении': 'PDF in the app',
    'Сохранение PDF работает в настольном приложении StickerPrint.': 'Saving PDF works in the StickerPrint desktop app.',
    'Печать без диалога на выбранный принтер. Масштаб 100%, поля 0.': 'Printing without a dialog to the selected printer. Scale 100%, margins 0.',
    'Проверьте формат бумаги в драйвере принтера.': 'Check the paper format in the printer driver.',
    'Печать': 'Print',
    'бумаги': 'paper',
    'Значение корректно для': 'Value is valid for',
    'В ячейках работают поля': 'Fields work in cells:',
    'Стрелки и Delete двигают элемент, когда фокус на холсте: кликните по этикетке. Внутри поля работает обычное редактирование текста.': 'Arrow keys and Delete move the element when the canvas has focus: click the label. Inside a field, normal text editing works.',
    'Пример: От 20, До 10, Шаг -1, Копий 10 → номера 20…10 по 10 копий.': 'Example: From 20, To 10, Step -1, Copies 10 → numbers 20…10, 10 copies each.',
    'В значении штрихкода нет': 'The barcode value does not contain',
    '— серия не подставится. Добавьте его в «Значение», например': '— the series will not be substituted. Add it to “Value”, for example',
    '— серия не подставится. Откройте штрихкод в дизайне и добавьте поле.': '— the series will not be substituted. Open the barcode in the designer and add the field.',
    'Значений:': 'Values:',
    '· этикеток серии:': '· series labels:',
    '(до умножения на копии строки и задания).': '(before multiplying by row and job copies).',
    'Расчёт:': 'Calculation:',
    '. «Колонок» и «Строк» = 0 — автоматически. «Пропуск» — сколько ячеек пропустить на первом листе.': '. “Columns” and “Rows” = 0 means automatic. “Skip” is how many cells to skip on the first sheet.',
    'Смещение корректирует положение печати, если принтер сдвигает картинку. Положительное — вправо/вниз.': 'The offset adjusts the print position if the printer shifts the image. Positive values move right/down.',
    'Толщина линии — это высота элемента (сейчас': 'Line thickness is the element height (currently',
    'мм). Меняйте её полем «Высота» или ручкой на холсте.': ' mm). Change it with the “Height” field or the handle on the canvas.',
    'В тексте используйте': 'Use',
    '. Значение увеличивается на шаг для каждой копии.': '. The value increases by the step for each copy.',
    'Подставляйте поля в текст как': 'Insert fields into text as',
    '. Клик по чипу вставит поле в текст выбранного элемента:': '. Clicking a chip inserts the field into the selected element text:',
    'Ячейки: текст и поля, например': 'Cells: text and fields, for example',
    'Колонка': 'Column',

    /* Page setup */
    'Свой размер': 'Custom size',
    'A4 — 210 × 297 мм': 'A4 — 210 × 297 mm',
    'A5 — 148 × 210 мм': 'A5 — 148 × 210 mm',
    'Letter — 216 × 279 мм': 'Letter — 216 × 279 mm',
    'Термо (рулон)': 'Thermal (roll)',
    'Книжная': 'Portrait',
    'Альбомная': 'Landscape',
    'Шаг = ширина этикетки + зазор по ширине. Количество в ряд ограничено шириной рулона и драйвером.': 'Step = label width + width gap. The number across is limited by roll width and the driver.',
    'Поля листа': 'Sheet margins',
    'Сбросить поля (5 мм, зазор 2 мм)': 'Reset margins (5 mm, gap 2 mm)',
    'Этикетка (Ш × В)': 'Label (W × H)',
    'Для термоэтикетки зазор добавляется к высоте страницы автоматически.': 'For thermal labels, the gap is added to the page height automatically.',
    '0 = автоматически по размеру листа.': '0 = automatic based on sheet size.',
    'Авто (0 колонок / 0 строк)': 'Auto (0 columns / 0 rows)',
    'Корректировка, если принтер сдвигает картинку.': 'Adjustment if the printer shifts the image.',
    'Начало печати': 'Print start',
    'Для начатого листа: сколько ячеек пропустить.': 'For a partially used sheet: how many cells to skip.',
    'Пунктир — граница полей листа. Голубые ячейки — этикетки.': 'Dashed line — sheet margin boundary. Blue cells — labels.',
    'Настройка страницы': 'Page setup',
    'Настройки страницы применены': 'Page settings applied',
    'Предпросмотр': 'Preview',

    /* Updates */
    'Проверить обновления': 'Check for updates',
    'Обновить': 'Update',
    'МБ': 'MB',
    'Обновления доступны в приложении StickerPrint': 'Updates are available in the StickerPrint desktop app',
    'Текущая версия': 'Current version',
    'Последняя проверка': 'Last check',
    'Источник обновлений': 'Update source',
    'Папка с': 'A folder with',
    'и установщиком, либо прямой URL к updates.json. Для сетевой папки нужен доступ на чтение.': 'and the installer, or a direct URL to updates.json. A network folder requires read access.',
    'Проверять при запуске': 'Check at startup',
    'Установщик скачивается с проверкой SHA-256, затем приложение тихо обновляется и перезапускается. Перед установкой закройте другие копии StickerPrint.': 'The installer is downloaded with SHA-256 verification, then the app updates silently and restarts. Close other StickerPrint copies before installing.',
    'Обновления': 'Updates',
    'Из файла…': 'From file…',
    'Проверить': 'Check',
    'Скачать и установить': 'Download and install',
    'Укажите источник обновлений: сетевую папку или URL к updates.json.': 'Specify an update source: a network folder or a URL to updates.json.',
    'Нажмите «Проверить», чтобы узнать о новой версии.': 'Click “Check” to look for a new version.',
    'Источник изменён — нажмите «Проверить».': 'Source changed — click “Check”.',
    'Укажите папку или URL с updates.json.': 'Specify a folder or URL with updates.json.',
    'Проверка обновлений…': 'Checking for updates…',
    'неизвестная ошибка': 'unknown error',
    'Нажмите «Скачать и установить».': 'Click “Download and install”.',
    'Сначала нажмите «Проверить» — после этого станет доступна установка.': 'Click “Check” first — installation will then become available.',
    'Скачивание обновления…': 'Downloading update…',
    'Запускаю установку. Приложение закроется и откроется уже обновлённым…': 'Starting installation. The app will close and reopen updated…',
    'Установка идёт. Это окно закроется автоматически…': 'Installation in progress. This window will close automatically…',
    'Установить обновление из файла?': 'Install update from file?',
    'Установить': 'Install',
    'Запускаю установщик…': 'Starting the installer…',
    'Скачать': 'Download',
    'Размер:': 'Size:',

    /* Store / misc statuses */
    'Нет активного шаблона': 'No active template',
    'Добавьте хотя бы одну строку и укажите количество копий': 'Add at least one row and specify the number of copies',
    'Нет этикеток для печати': 'No labels to print',
    'Нет данных для печати.': 'No data to print.',
    'Не выбран принтер.': 'No printer selected.',
    'В шаблоне нет видимых элементов.': 'The template has no visible elements.',
    'У штрихкода включена серия, но в значении нет {{serial}}. Добавьте поле в значение штрихкода.': 'The barcode has a series enabled, but the value has no {{serial}}. Add the field to the barcode value.',
    'Серия штрихкода пустая: проверьте поля «От», «До» и «Шаг».': 'The barcode series is empty: check the “From”, “To” and “Step” fields.',
    'пусто': 'empty',
    'Файл не похож на шаблон стикера': 'The file does not look like a sticker template',
    'Сохранение…': 'Saving…',
    'Сохранено': 'Saved',
    'Готово': 'Ready',
    'Импорт': 'Import',
    'Подтвердите действие': 'Confirm action',
    'Продолжить': 'Continue',
    'Закрыть': 'Close',
    'Принтеров найдено:': 'Printers found:',
    'Принтеры не найдены': 'No printers found',
    'Не удалось открыть файл:': 'Could not open the file:',
    'Не удалось открыть шаблон:': 'Could not open the template:',
    'Не удалось открыть настройки:': 'Could not open settings:',
    'Не удалось сохранить PDF:': 'Could not save PDF:',
    'Не удалось получить настройки обновлений:': 'Could not get update settings:',
    'Не удалось проверить обновления:': 'Could not check for updates:',
    'Не удалось скачать обновление:': 'Could not download the update:',
    'Не удалось установить обновление:': 'Could not install the update:',
    'Не удалось выбрать файл:': 'Could not select the file:',
    'Не удалось запустить установщик:': 'Could not launch the installer:',
    'Не удалось сохранить локально:': 'Could not save locally:',
    'Ошибка сохранения:': 'Save error:',
    'Ошибка сохранения настроек:': 'Settings save error:',
    'Ошибка проверки:': 'Check error:',
    'Ошибка скачивания:': 'Download error:',
    'Ошибка установки:': 'Installation error:',
    'Скачивание обновления:': 'Downloading update:',
    'Установлена последняя версия:': 'The latest version is installed:',
    'Открыт шаблон «': 'Opened template “',
    'Шаблон «': 'Template “',
    'Скопировано строк:': 'Copied lines:',
    'Текст сохранён:': 'Text saved:',
    'Шаблон сохранён:': 'Template saved:',
    'Импортировано строк:': 'Rows imported:',
    'Отправлено на печать:': 'Sent to print:',
    'Сначала выберите принтер в списке справа.': 'Select a printer in the list on the right first.',
    'Печать (': 'Print (',
    'Лист 1 из': 'Sheet 1 of',
    'Ещё': 'More',
    'знач. ×': 'values ×',
    'копий': 'copies',
    'шт. на лист': 'per sheet',
    'Логотип': 'Logo',
    'Code 128 (любой текст)': 'Code 128 (any text)',
    'EAN-13 (12–13 цифр)': 'EAN-13 (12–13 digits)',
    'UPC-A (11–12 цифр)': 'UPC-A (11–12 digits)',
    '— дальше редактирование и печать идут без BarTender.': '— after that, editing and printing work without BarTender.',
    'Мы извлекли картинку-превью. Создайте шаблон с подложкой, обведите элементы заново и сохраните в': 'We extracted the preview image. Create a template with the background, trace the elements again and save it as',
    'Создайте шаблон нужного размера и повторите дизайн вручную. Сохранять будем в': 'Create a template of the required size and recreate the design manually. It will be saved as',
    'можно использовать и в тексте.': 'can also be used in text.',
    ', колонок:': ', columns:',
    '. Сопоставление — по названию поля или его коду (например, «Цена» или «price»).': '. Matching is by field name or code (for example, “Цена” or “price”).',
    'В драйвере принтера задан формат': 'The printer driver has format',
    ' и поля 0.': ' and 0 margins.',
    'Выбрать файл…': 'Choose file…',
    'Excel (.xlsx, .xls) или CSV. Файл можно перетащить в это окно.': 'Excel (.xlsx, .xls) or CSV. You can drag the file into this window.',
    'Перетащите сюда файл Excel/CSV': 'Drop an Excel/CSV file here',
    'или вставьте CSV в поле ниже': 'or paste CSV into the field below',
    'Лист': 'Sheet',
    'Первая строка — заголовки': 'First row contains headers',
    'Добавить к текущим строкам': 'Append to current rows',
    'Сопоставьте колонки файла с полями этикетки': 'Match the file columns to label fields',
    'Колонка в файле': 'File column',
    'Образец': 'Sample',
    'Печатать как': 'Print as',
    '— не печатать —': '— do not print —',
    'Импорт из Excel / CSV': 'Import from Excel / CSV',
    'Импорт': 'Import',
    'Импортировать': 'Import',
    'Нет строк для импорта': 'There are no rows to import',
    'Сопоставьте хотя бы одну колонку с полем этикетки': 'Match at least one column to a label field',
    'Библиотека Excel не загружена': 'The Excel library is not loaded',
    'Не удалось прочитать файл': 'Could not read the file',
    'Не удалось распознать CSV': 'Could not parse the CSV',
    'Вставьте CSV с данными': 'Paste CSV data',
    'Поддерживаются .sticker, .json, .btw, изображения (JPG, PNG, WebP, SVG) и PDF': 'Supported: .sticker, .json, .btw, images (JPG, PNG, WebP, SVG) and PDF',
    'Редактировать текст…': 'Edit text…',
    'Редактировать текст': 'Edit text',
    'Текст обновлён': 'Text updated'
  };

  /* Explicit patterns for composite dynamic strings (RU source → EN). */
  var PATTERN_LIST = [
    ['Шаблон «{0}» будет удалён. Это действие нельзя отменить.', 'Template “{0}” will be deleted. This action cannot be undone.'],
    ['Шаблон «{0}» создан', 'Template “{0}” created'],
    ['Открыт шаблон «{0}»', 'Opened template “{0}”'],
    ['Скопировано строк: {0}', 'Copied lines: {0}'],
    ['Текст сохранён: {0}', 'Text saved: {0}'],
    ['Шаблон сохранён: {0}', 'Template saved: {0}'],
    ['Импортировано строк: {0}', 'Rows imported: {0}'],
    ['Строк в файле: {0}. Сопоставление — по названию поля или его коду (например, «Цена» или «price»).', 'Rows in file: {0}. Matching is by field name or code (for example, “Цена” or “price”).'],
    ['Ни одна колонка не сопоставлена с полями шаблона. Назовите колонки как поля: {0}', 'No column matched the template fields. Name the columns like the fields: {0}'],
    ['Шаблон «{0}» создан', 'Template “{0}” created'],
    ['Доступно обновление {0}', 'Update available: {0}'],
    ['Доступна версия {0} (сейчас {1}).', 'Version {0} is available (current: {1}).'],
    ['Установлена последняя версия: {0}.', 'The latest version is installed: {0}.'],
    ['Скачивание обновления: {0}%', 'Downloading update: {0}%'],
    ['Будет запущен «{0}». Приложение закроется и перезапустится.', '“{0}” will be launched. The app will close and restart.'],
    ['Отправка 1 этикетки на «{0}»…', 'Sending 1 label to “{0}”…'],
    ['Готово: тестовая этикетка отправлена на «{0}».', 'Done: test label sent to “{0}”.'],
    ['Открываю настройки драйвера «{0}»', 'Opening driver settings for “{0}”'],
    ['Принтеров найдено: {0}', 'Printers found: {0}'],
    ['PDF-проверка сохранена: {0}', 'PDF check saved: {0}'],
    ['PDF сохранён: {0}', 'PDF saved: {0}'],
    ['Отправлено на печать: {0}', 'Sent to print: {0}'],
    ['Слишком много этикеток за один раз: {0}. Уменьшите серию или копии.', 'Too many labels at once: {0}. Reduce the series or copies.'],
    ['Слишком много этикеток за один раз: {0}. Разделите печать на части до 2000.', 'Too many labels at once: {0}. Split printing into parts of up to 2000.'],
    ['Этикетка {0} × {1} мм не помещается в область листа {2} × {3} мм. Уменьшите поля листа или размер этикетки.', 'Label {0} × {1} mm does not fit the {2} × {3} mm sheet area. Reduce the sheet margins or the label size.'],
    ['Штрихкод {0} («{1}»): {2}.', 'Barcode {0} (“{1}”): {2}.'],
    ['Поле {0} скопировано', 'Field {0} copied'],
    ['Не удалось скопировать. Вставьте {0} вручную.', 'Could not copy. Insert {0} manually.'],
    ['Вставьте {0} в текст вручную.', 'Insert {0} into the text manually.'],
    ['Колонка {0}', 'Column {0}'],
    ['Значение корректно для {0}.', 'Value is valid for {0}.'],
    ['Значений: {0} · этикеток серии: {1} (до умножения на копии строки и задания).', 'Values: {0} · series labels: {1} (before multiplying by row and job copies).'],
    ['Строк: {0}, колонок: {1}.', 'Rows: {0}, columns: {1}.'],
    ['Расчёт: {0}. «Колонок» и «Строк» = 0 — автоматически. «Пропуск» — сколько ячеек пропустить на первом листе.', 'Calculation: {0}. “Columns” and “Rows” = 0 means automatic. “Skip” is how many cells to skip on the first sheet.'],
    ['Толщина линии — это высота элемента (сейчас {0} мм). Меняйте её полем «Высота» или ручкой на холсте.', 'Line thickness is the element height (currently {0} mm). Change it with the “Height” field or the handle on the canvas.'],
    ['Неизвестные поля: {0} — они напечатаются пустыми.', 'Unknown fields: {0} — they will be printed empty.'],
    ['Печать ({0})', 'Print ({0})'],
    ['Лист 1 из {0} · {1}', 'Sheet 1 of {0} · {1}'],
    ['Ещё {0} {1} будет напечатано', '{0} more {1} will be printed'],
    ['… и ещё {0} {1}', '… and {0} more {1}'],
    ['В рулон {0} мм помещается {1} в ряд. Шаг: {2} мм.', '{1} across fit in a {0} mm roll. Step: {2} mm.'],
    ['Запрошено {0} — не помещается.', '{0} requested — does not fit.'],
    ['Страница: {0} × {1} мм', 'Page: {0} × {1} mm'],
    ['В ряд: {0} × {1} мм, зазор {2} мм, шаг {3} мм', 'Across: {0} × {1} mm, gap {2} mm, step {3} mm'],
    ['Зазор по длине: {0} мм', 'Length gap: {0} mm'],
    ['В рулон {0} мм помещается {1} в ряд; запрошено {2}. Ограничение драйвера/ширины рулона.', '{1} across fit in a {0} mm roll; {2} requested. Driver/roll width limit.'],
    ['Сетка: {0} × {1} = {2} шт. на лист', 'Grid: {0} × {1} = {2} per sheet'],
    ['Этикетка: {0} × {1} мм', 'Label: {0} × {1} mm'],
    ['Поля: слева {0} · справа {1} · сверху {2} · снизу {3} мм', 'Margins: left {0} · right {1} · top {2} · bottom {3} mm'],
    ['Этикетка не помещается в область листа: доступно {0} × {1} мм.', 'The label does not fit the sheet area: {0} × {1} mm available.'],
    ['Запрошено колонок: {0}, помещается: {1}.', 'Columns requested: {0}, fits: {1}.'],
    ['Запрошено строк: {0}, помещается: {1}.', 'Rows requested: {0}, fits: {1}.'],
    ['Пропуск ячеек больше, чем ячеек на листе ({0}).', 'Cell skip is greater than the cells on the sheet ({0}).'],
    ['Ошибка сохранения: {0}', 'Save error: {0}'],
    ['Ошибка сохранения настроек: {0}', 'Settings save error: {0}'],
    ['Не удалось сохранить локально: {0}', 'Could not save locally: {0}'],
    ['Не удалось открыть файл: {0}', 'Could not open the file: {0}'],
    ['Не удалось открыть шаблон: {0}', 'Could not open the template: {0}'],
    ['Не удалось открыть настройки: {0}', 'Could not open settings: {0}'],
    ['Не удалось сохранить PDF: {0}', 'Could not save PDF: {0}'],
    ['Не удалось получить настройки обновлений: {0}', 'Could not get update settings: {0}'],
    ['Не удалось проверить обновления: {0}', 'Could not check for updates: {0}'],
    ['Не удалось скачать обновление: {0}', 'Could not download the update: {0}'],
    ['Не удалось установить обновление: {0}', 'Could not install the update: {0}'],
    ['Не удалось выбрать файл: {0}', 'Could not select the file: {0}'],
    ['Не удалось запустить установщик: {0}', 'Could not launch the installer: {0}'],
    ['Ошибка проверки: {0}', 'Check error: {0}'],
    ['Ошибка скачивания: {0}', 'Download error: {0}'],
    ['Ошибка установки: {0}', 'Installation error: {0}'],
    ['{0} × {1} = {2} шт. на лист', '{0} × {1} = {2} per sheet'],
    ['× {0} мм, зазор {1} мм, шаг {2} мм', '× {0} mm, gap {1} mm, step {2} mm'],
    ['{0} × {1} мм', '{0} × {1} mm'],
    ['{0} мм', '{0} mm']
  ];

  /* ------------------------------------------------------------------ */
  /* Dictionaries and helpers                                            */
  /* ------------------------------------------------------------------ */

  var SOURCE = {};
  var PREFIX = [];
  var PATTERNS = [];
  var EN_EXACT = {};
  var EN_PATTERNS = [];
  var current = 'ru';
  var listeners = [];
  var textState = new WeakMap();
  var attrState = new WeakMap();
  var observer = null;
  var applying = false;

  function eachMessage(fn) {
    Object.keys(MESSAGES).forEach(function (key) {
      fn(MESSAGES[key].ru, MESSAGES[key].en);
    });
  }

  eachMessage(function (ru, en) { SOURCE[ru] = en; });
  Object.keys(EXTRA).forEach(function (ru) { SOURCE[ru] = EXTRA[ru]; });

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function compilePatterns() {
    PATTERNS = PATTERN_LIST.map(function (pair) {
      var parts = pair[0].split(/(\{\d\})/);
      var source = '^';
      parts.forEach(function (part) {
        var token = part.match(/^\{(\d)\}$/);
        if (token) source += '([\\s\\S]*?)';
        else source += escapeRegExp(part);
      });
      source += '$';
      return {
        re: new RegExp(source),
        en: pair[1],
        ru: pair[0],
        spaces: (pair[0].match(/\{\d\}/g) || []).length
      };
    }).sort(function (a, b) { return b.ru.length - a.ru.length; });

    Object.keys(SOURCE).forEach(function (ru) {
      if (/[:：]$/.test(ru.trim())) PREFIX.push(ru.trim());
    });
    PREFIX.sort(function (a, b) { return b.length - a.length; });
  }

  function compileNamedPattern(en, ru) {
    var parts = String(en).split(/(\{[a-zA-Z0-9_]+\})/);
    var source = '^';
    parts.forEach(function (part) {
      var token = part.match(/^\{([a-zA-Z0-9_]+)\}$/);
      if (token) source += '(?<' + token[1] + '>[\\s\\S]*?)';
      else source += escapeRegExp(part);
    });
    source += '$';
    return { kind: 'named', re: new RegExp(source), en: en, ru: ru };
  }

  function compileIndexedPattern(en, ru) {
    var parts = String(en).split(/(\{\d\})/);
    var source = '^';
    parts.forEach(function (part) {
      var token = part.match(/^\{(\d)\}$/);
      if (token) source += '([\\s\\S]*?)';
      else source += escapeRegExp(part);
    });
    source += '$';
    return { kind: 'indexed', re: new RegExp(source), en: en, ru: ru };
  }

  function buildReverse() {
    eachMessage(function (ru, en) {
      if (en && en !== ru && en.indexOf('{') < 0 && !Object.prototype.hasOwnProperty.call(EN_EXACT, en)) {
        EN_EXACT[en] = ru;
      }
      if (en && en !== ru && /\{[a-zA-Z0-9_]+\}/.test(en)) EN_PATTERNS.push(compileNamedPattern(en, ru));
    });
    Object.keys(EXTRA).forEach(function (ru) {
      var en = EXTRA[ru];
      if (en && en !== ru && en.indexOf('{') < 0 && !Object.prototype.hasOwnProperty.call(EN_EXACT, en)) {
        EN_EXACT[en] = ru;
      }
    });
    PATTERN_LIST.forEach(function (pair) {
      if (pair[0] === pair[1]) return;
      if (/\{\d\}/.test(pair[1])) EN_PATTERNS.push(compileIndexedPattern(pair[1], pair[0]));
    });
    [
      ['{0} — found', '{0} — найден'],
      ['{0} — not found', '{0} — не найден'],
      ['{0} — not installed', '{0} — нет в системе'],
      ['{0} label', '{0} этикетка'],
      ['{0} labels', '{0} этикетки'],
      ['{0} page', '{0} страница'],
      ['{0} pages', '{0} страницы'],
      ['{0} sheet', '{0} лист'],
      ['{0} sheets', '{0} листа']
    ].forEach(function (pair) {
      EN_PATTERNS.push(compileIndexedPattern(pair[0], pair[1]));
    });
    EN_PATTERNS.sort(function (a, b) { return b.en.length - a.en.length; });
  }

  compilePatterns();
  buildReverse();

  function applyParams(template, params) {
    if (!params) return template;
    return String(template).replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, name) {
      return params[name] != null ? params[name] : match;
    });
  }

  function translateCore(core) {
    if (Object.prototype.hasOwnProperty.call(SOURCE, core)) return SOURCE[core];

    for (var i = 0; i < PATTERNS.length; i++) {
      var p = PATTERNS[i];
      var m = core.match(p.re);
      if (m) {
        return p.en.replace(/\{(\d)\}/g, function (match, index) {
          return m[Number(index) + 1] != null ? m[Number(index) + 1] : '';
        });
      }
    }

    for (var j = 0; j < PREFIX.length; j++) {
      var key = PREFIX[j];
      if (core.indexOf(key) === 0 && core.length > key.length) {
        var rest = core.slice(key.length);
        if (/^\s*\S/.test(rest)) return SOURCE[key] + rest;
      }
    }
    return core;
  }

  function translateText(value) {
    var text = value == null ? '' : String(value);
    if (!/[\u0400-\u04FF]/.test(text)) return text;
    if (text.indexOf('\n') >= 0) {
      return text.split('\n').map(translateText).join('\n');
    }
    var leading = (text.match(/^\s*/) || [''])[0];
    var trailing = (text.match(/\s*$/) || [''])[0];
    var core = text.slice(leading.length, text.length - trailing.length);
    if (!core) return text;
    var translated = translateCore(core);
    if (translated === core) return text;
    return leading + translated + trailing;
  }

  function t(key, params) {
    var message = MESSAGES[key];
    if (message) return applyParams(current === 'ru' ? message.ru : message.en, params);
    if (Object.prototype.hasOwnProperty.call(SOURCE, key)) {
      return applyParams(current === 'ru' ? key : SOURCE[key], params);
    }
    return applyParams(key, params);
  }

  function plural(n, ruForms, enForms) {
    if (current === 'ru') {
      var abs = Math.abs(n) % 100;
      var last = abs % 10;
      if (abs > 10 && abs < 20) return ruForms[2];
      if (last > 1 && last < 5) return ruForms[1];
      if (last === 1) return ruForms[0];
      return ruForms[2];
    }
    return n === 1 ? enForms[0] : enForms[1];
  }

  function labelWord(n) {
    return plural(n, ['этикетка', 'этикетки', 'этикеток'], ['label', 'labels']);
  }

  function pageWord(n) {
    return plural(n, ['страница', 'страницы', 'страниц'], ['page', 'pages']);
  }

  function sheetWord(n) {
    return plural(n, ['лист', 'листа', 'листов'], ['sheet', 'sheets']);
  }

  /* ------------------------------------------------------------------ */
  /* DOM localization                                                    */
  /* ------------------------------------------------------------------ */

  var SKIP_SELECTOR = [
    '.sp-label', '#canvas-label', '#canvas-stage', '.canvas-label',
    'canvas', 'svg', 'script', 'style', 'noscript',
    '.rich-editor', '[contenteditable="true"]',
    '#preview', '.preview-scale', '.csv-preview', '.btw-text-list',
    '.tpl-name', '.layer-name',
    '[data-i18n-skip]'
  ].join(',');

  function isSkipped(node) {
    var el = node.nodeType === 1 ? node : node.parentNode;
    if (!el || !el.closest) return true;
    return !!el.closest(SKIP_SELECTOR);
  }

  function isReverseZone(node) {
    var el = node.nodeType === 1 ? node : node.parentNode;
    return !!(el && el.closest && el.closest('.modal-overlay, #toast-root'));
  }

  function reverseCore(core) {
    if (Object.prototype.hasOwnProperty.call(EN_EXACT, core)) return EN_EXACT[core];
    for (var i = 0; i < EN_PATTERNS.length; i++) {
      var p = EN_PATTERNS[i];
      var m = core.match(p.re);
      if (!m) continue;
      var candidate;
      if (p.kind === 'named') {
        candidate = p.ru.replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, name) {
          return m.groups && m.groups[name] != null ? m.groups[name] : match;
        });
      } else {
        candidate = p.ru.replace(/\{(\d)\}/g, function (match, index) {
          return m[Number(index) + 1] != null ? m[Number(index) + 1] : '';
        });
      }
      if (candidate !== core) return candidate;
    }
    return core;
  }

  function reverseText(value) {
    var text = value == null ? '' : String(value);
    if (!/[A-Za-z]/.test(text)) return text;
    if (text.indexOf('\n') >= 0) {
      return text.split('\n').map(reverseText).join('\n');
    }
    var leading = (text.match(/^\s*/) || [''])[0];
    var trailing = (text.match(/\s*$/) || [''])[0];
    var core = text.slice(leading.length, text.length - trailing.length);
    if (!core) return text;
    var translated = reverseCore(core);
    if (translated === core) return text;
    return leading + translated + trailing;
  }

  function translateNode(node) {
    if (!node || node.nodeType !== 3) return;
    if (isSkipped(node)) return;
    var state = textState.get(node);
    var value = node.nodeValue;

    if (current === 'ru') {
      if (state && state.en != null && value === state.en && state.ru != null) {
        node.nodeValue = state.ru;
        return;
      }
      if (isReverseZone(node)) {
        var back = reverseText(value);
        if (back !== value) node.nodeValue = back;
      }
      return;
    }

    if (state && value === state.en) return;
    var next = translateText(value);
    if (next === value) {
      if (state && value !== state.ru) textState.delete(node);
      return;
    }
    textState.set(node, { ru: value, en: next });
    if (!applying) {
      applying = true;
      try { node.nodeValue = next; } finally { applying = false; }
    } else {
      node.nodeValue = next;
    }
  }

  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];

  function translateAttr(el, attr) {
    if (!el || el.nodeType !== 1) return;
    if (isSkipped(el)) return;
    if (el.hasAttribute('data-i18n-' + attr)) return;
    var value = el.getAttribute(attr);
    if (!value || !/[\u0400-\u04FF]/.test(value)) return;
    var record = attrState.get(el);
    if (!record) { record = {}; attrState.set(el, record); }
    var state = record[attr];

    if (current === 'ru') {
      if (state && state.en != null && value === state.en && state.ru != null) {
        el.setAttribute(attr, state.ru);
      }
      return;
    }

    if (state && value === state.en) return;
    var next = translateText(value);
    if (next === value) return;
    record[attr] = { ru: value, en: next };
    el.setAttribute(attr, next);
  }

  function localizeElement(el) {
    translateNode(el);
    if (el.nodeType === 1) {
      ATTRS.forEach(function (attr) { translateAttr(el, attr); });
    }
    var walker = document.createTreeWalker(
      el.nodeType === 1 ? el : el.parentNode,
      NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
      {
        acceptNode: function (node) {
          if (isSkipped(node)) return NodeFilter.FILTER_REJECT;
          return node.nodeType === 3 || node.nodeType === 1 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        }
      }
    );
    var node = walker.nextNode();
    while (node) {
      if (node.nodeType === 3) translateNode(node);
      else ATTRS.forEach(function (attr) { translateAttr(node, attr); });
      node = walker.nextNode();
    }
  }

  function applyStatic(root) {
    root.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var text = t(key);
      if (text !== key && text !== el.textContent) el.textContent = text;
    });
    root.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-title');
      var text = t(key);
      if (text !== key) el.setAttribute('title', text);
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      var text = t(key);
      if (text !== key) el.setAttribute('placeholder', text);
    });
    root.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-aria-label');
      var text = t(key);
      if (text !== key) el.setAttribute('aria-label', text);
    });
  }

  function applyTranslations(root) {
    var scope = root || document.body || document.documentElement;
    if (!scope || !scope.querySelectorAll) return;
    applyStatic(scope);
    localizeElement(scope);
  }

  function setLang(lang) {
    var next = lang === 'en' ? 'en' : 'ru';
    if (next === current) {
      if (document.documentElement) document.documentElement.lang = next;
      return current;
    }
    current = next;
    try { localStorage.setItem(STORAGE_KEY, current); } catch (err) { /* ignore */ }
    if (document.documentElement) document.documentElement.lang = current;
    applyTranslations(document.body);
    listeners.forEach(function (fn) {
      try { fn(current); } catch (err) { console.error(err); }
    });
    try {
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { lang: current } }));
    } catch (err) { /* ignore */ }
    return current;
  }

  function getLang() { return current; }

  function onLangChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  function offLangChange(fn) {
    listeners = listeners.filter(function (item) { return item !== fn; });
  }

  function startObserver() {
    if (observer || !document.body || typeof MutationObserver !== 'function') return;
    observer = new MutationObserver(function (mutations) {
      if (current === 'ru') return;
      mutations.forEach(function (mutation) {
        if (mutation.type === 'characterData') {
          translateNode(mutation.target);
          return;
        }
        if (mutation.type === 'attributes') {
          if (mutation.target && mutation.target.nodeType === 1) {
            var attr = mutation.attributeName;
            if (ATTRS.indexOf(attr) >= 0) translateAttr(mutation.target, attr);
          }
          return;
        }
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType === 3) translateNode(node);
          else if (node.nodeType === 1) localizeElement(node);
        });
      });
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS
    });
  }

  function boot() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ru') current = saved;
    } catch (err) { /* ignore */ }
    if (document.documentElement) document.documentElement.lang = current;
    applyTranslations(document.body);
    startObserver();
  }

  SP.i18n = {
    t: t,
    plural: plural,
    labelWord: labelWord,
    pageWord: pageWord,
    sheetWord: sheetWord,
    translateText: translateText,
    reverseText: reverseText,
    applyTranslations: applyTranslations,
    setLang: setLang,
    getLang: getLang,
    onLangChange: onLangChange,
    offLangChange: offLangChange,
    messages: MESSAGES,
    source: SOURCE
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
