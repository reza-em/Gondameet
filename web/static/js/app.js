let ws = null;
let currentChannelID = null;
let currentRoom = null;
let meetingChatMessages = [];
let whiteboardTool = 'pen';
let whiteboardInitialized = false;
let whiteboardIsDrawing = false;
let whiteboardCurrentStroke = [];
let isCameraEnabled = false;
let cameraStream = null;
let cameraSender = null;
let isMuted = false;
let reconnectAttempts = 0;
let currentLang = localStorage.getItem('gondameet.lang') || 'fa';
let translations = {};

const i18nFallback = {
    fa: {
        join_room: 'ورود به اتاق', create_room: 'ساخت اتاق جدید', leave_room: 'خروج از اتاق', participants: 'کاربران حاضر', chat: 'گفتگو', whiteboard: 'تخته سفید', mic_on: 'فعال‌کردن میکروفون', mic_off: 'قطع میکروفون', screen_share: 'اشتراک صفحه', settings: 'تنظیمات',
        empty_states: { no_channels: 'هنوز کانالی وجود ندارد', create_channel_hint: 'برای شروع، از بالا یک کانال بسازید', select_voice_channel: 'یک کانال صوتی انتخاب کنید', select_voice_channel_hint: 'برای پیوستن و شروع گفتگو روی یک کانال کلیک کنید', no_users: 'هنوز کسی اینجا نیست', invite_users: 'دوستانتان را برای پیوستن دعوت کنید' },
        system_messages: { user_joined: 'کاربر وارد جلسه شد', user_left: 'کاربر جلسه را ترک کرد', joined_room: 'شما وارد {{room}} شدید', left_room: 'شما از {{room}} خارج شدید', connected: 'متصل', reconnecting: 'در حال اتصال مجدد...', voice_connected: 'صدا وصل است', connecting: 'در حال اتصال...', voice_disconnected: 'صدا قطع شد', connection_failed: 'اتصال ناموفق', connection_closed: 'اتصال بسته شد', mic_denied: 'دسترسی به میکروفون رد شد' },
        brand: 'Gondameet', login_subtitle: 'وارد شوید و با دوستانتان صحبت کنید', username: 'ایمیل', password: 'رمز عبور', username_placeholder: 'ایمیل خود را وارد کنید', password_placeholder: 'رمز عبور را وارد کنید', login: 'ورود', register: 'ثبت‌نام کنید', register_title: 'ساخت حساب کاربری', register_subtitle: 'ایمیل خود را وارد کنید و شروع کنید', register_username_placeholder: 'ایمیل خود را وارد کنید', register_password_placeholder: 'یک رمز عبور انتخاب کنید', create_account: 'ساخت حساب', no_account: 'حساب کاربری ندارید؟', has_account: 'قبلاً حساب ساخته‌اید؟',
        rooms_title: 'اتاق‌های جلسه', rooms_subtitle: 'یک اتاق را انتخاب کنید و وارد محیط صدا شوید', rooms: 'اتاق‌ها', room_public: 'اتاق عمومی', room_public_desc: 'برای گفتگوهای روزمره', room_meeting_1: 'اتاق جلسه ۱', room_meeting_1_desc: 'برای جلسه‌های کاری', room_test: 'اتاق تست', room_test_desc: 'برای بررسی صدا و اتصال', new_room: 'اتاق جدید', active_room: 'اتاق فعال', channel_name_placeholder: 'نام کانال جدید...', logout: 'خروج', room_entering: 'در حال ورود به:', meeting_chat: 'گفتگوی جلسه', chat_hint: 'پیام‌ها فقط در همین نشست نمایش داده می‌شوند', close_chat: 'بستن گفتگو', message_placeholder: 'پیام خود را بنویسید...', send: 'ارسال', send_file: '📎 ارسال فایل',
        shared_viewing: 'در حال مشاهده مشترک', pen: 'قلم', eraser: 'پاک‌کن', clear: 'پاک کردن', save: 'ذخیره', close: 'بستن', admin_panel: 'پنل مدیریت', users: 'کاربران', system_settings: 'تنظیمات سیستم', admin_dashboard: 'داشبورد مدیریت', admin_subtitle: 'مدیریت کاربران، اتاق‌ها و قابلیت‌های سیستم', system_status_active: 'وضعیت سیستم: فعال', user_management: 'مدیریت کاربران', user_management_hint: 'لیست، ایجاد، ویرایش و حذف کاربران', create: 'ایجاد', role: 'نقش', status: 'وضعیت', actions: 'عملیات', admin: 'مدیر', user: 'کاربر', active: 'فعال', edit: 'ویرایش', delete: 'حذف', room_management: 'مدیریت اتاق‌ها', room_management_hint: 'ایجاد، حذف و مشاهده اتاق‌های فعال', active_users_2: '۲ کاربر فعال', active_users_1: '۱ کاربر فعال', enable_camera: 'فعال‌سازی دوربین', enable_file_sharing: 'فعال‌سازی ارسال فایل', stable: 'پایدار', language: 'زبان',
        me: 'شما', upload_uploading: 'در حال بارگذاری...', upload_uploaded: 'بارگذاری شد', upload_failed: 'ناموفق', download: 'دانلود', file_image: 'تصویر', file_general: 'فایل', bytes: 'بایت', kilobytes: 'کیلوبایت', megabytes: 'مگابایت', whiteboard_cleared: 'تخته سفید پاک شد', save_demo: 'ذخیره فعلاً نمایشی است', users_present: '{{count}} کاربر حاضر', joining_channel: 'در حال ورود به کانال...', leave_channel: 'ترک کانال', camera: '📷 دوربین', camera_off: 'خاموش کردن دوربین', camera_denied: 'دسترسی به دوربین ممکن نیست', your_camera: 'دوربین شما', remote_video: 'نمایش ویدئوی دیگران', remote_video_hint: 'اگر جریان ویدئو دریافت شود، اینجا نمایش داده می‌شود', sensitivity: 'حساسیت', ptt: 'فشار برای صحبت: {{state}}', enabled: 'فعال', disabled: 'غیرفعال', ptt_hint: 'برای صحبت کلید فاصله را نگه دارید', your_screen: 'صفحه شما', sharing_screen_named: '{{user}} در حال اشتراک صفحه است', sharing_screen_unknown: 'یک نفر در حال اشتراک صفحه است', click_to_view: 'برای مشاهده کلیک کنید', stop_sharing: 'توقف اشتراک', connecting_screen_share: 'در حال اتصال به اشتراک صفحه...', mic_blocked_title: 'میکروفون مسدود است', mic_blocked_hint: 'روی آیکن قفل در نوار آدرس کلیک کنید، دسترسی میکروفون را فعال کنید و صفحه را دوباره بارگذاری کنید.'
    },
    en: {
        join_room: 'Join room', create_room: 'Create new room', leave_room: 'Leave room', participants: 'Participants', chat: 'Chat', whiteboard: 'Whiteboard', mic_on: 'Turn microphone on', mic_off: 'Mute microphone', screen_share: 'Screen share', settings: 'Settings',
        empty_states: { no_channels: 'No channels yet', create_channel_hint: 'Create one above to get started', select_voice_channel: 'Select a voice channel', select_voice_channel_hint: 'Click a channel to join and start talking', no_users: 'No one is here yet', invite_users: 'Invite your friends to join' },
        system_messages: { user_joined: 'User joined the meeting', user_left: 'User left the meeting', joined_room: 'You joined {{room}}', left_room: 'You left {{room}}', connected: 'Connected', reconnecting: 'Reconnecting...', voice_connected: 'Voice connected', connecting: 'Connecting...', voice_disconnected: 'Voice disconnected', connection_failed: 'Connection failed', connection_closed: 'Connection closed', mic_denied: 'Microphone access was denied' },
        brand: 'Gondameet', login_subtitle: 'Sign in and talk with your friends', username: 'Email', password: 'Password', username_placeholder: 'Enter your email', password_placeholder: 'Enter your password', login: 'Login', register: 'Create an account', register_title: 'Create account', register_subtitle: 'Enter your email and get started', register_username_placeholder: 'Enter your email', register_password_placeholder: 'Choose a password', create_account: 'Create account', no_account: "Don't have an account?", has_account: 'Already have an account?',
        rooms_title: 'Meeting rooms', rooms_subtitle: 'Choose a room and enter the voice space', rooms: 'Rooms', room_public: 'Public room', room_public_desc: 'For everyday conversations', room_meeting_1: 'Meeting room 1', room_meeting_1_desc: 'For work meetings', room_test: 'Test room', room_test_desc: 'For checking audio and connection', new_room: 'New room', active_room: 'Active room', channel_name_placeholder: 'New channel name...', logout: 'Logout', room_entering: 'Entering:', meeting_chat: 'Meeting chat', chat_hint: 'Messages are shown only in this session', close_chat: 'Close chat', message_placeholder: 'Write your message...', send: 'Send', send_file: '📎 Send file',
        shared_viewing: 'Shared viewing', pen: 'Pen', eraser: 'Eraser', clear: 'Clear', save: 'Save', close: 'Close', admin_panel: 'Admin panel', users: 'Users', system_settings: 'System settings', admin_dashboard: 'Admin dashboard', admin_subtitle: 'Manage users, rooms, and system features', system_status_active: 'System status: active', user_management: 'User management', user_management_hint: 'List, create, edit, and delete users', create: 'Create', role: 'Role', status: 'Status', actions: 'Actions', admin: 'Admin', user: 'User', active: 'Active', edit: 'Edit', delete: 'Delete', room_management: 'Room management', room_management_hint: 'Create, delete, and view active rooms', active_users_2: '2 active users', active_users_1: '1 active user', enable_camera: 'Enable camera', enable_file_sharing: 'Enable file sharing', stable: 'Stable', language: 'Language',
        me: 'You', upload_uploading: 'Uploading...', upload_uploaded: 'Uploaded', upload_failed: 'Failed', download: 'Download', file_image: 'Image', file_general: 'File', bytes: 'bytes', kilobytes: 'KB', megabytes: 'MB', whiteboard_cleared: 'Whiteboard cleared', save_demo: 'Save is UI-only for now', users_present: '{{count}} users present', joining_channel: 'Joining channel...', leave_channel: 'Leave channel', camera: '📷 Camera', camera_off: 'Turn camera off', camera_denied: 'Camera access is unavailable', your_camera: 'Your camera', remote_video: 'Remote video', remote_video_hint: 'If a video stream is received, it will appear here', sensitivity: 'Sensitivity', ptt: 'Push to talk: {{state}}', enabled: 'On', disabled: 'Off', ptt_hint: 'Hold Space to talk', your_screen: 'Your screen', sharing_screen_named: '{{user}} is sharing their screen', sharing_screen_unknown: 'Someone is sharing their screen', click_to_view: 'Click to view', stop_sharing: 'Stop sharing', connecting_screen_share: 'Connecting to screen share...', mic_blocked_title: 'Microphone blocked', mic_blocked_hint: 'Click the lock icon in the address bar, enable microphone access, and reload the page.'
    }
};
i18nFallback.fa.home = {
    site_name_fa: 'گندامیت',
    nav_services: 'خدمات',
    nav_plans: 'پلن‌ها',
    nav_order: 'ثبت سفارش',
    dashboard: 'داشبورد',
    start: 'شروع کنید',
    eyebrow: 'جلسه آنلاین، کلاس آنلاین و وبینار سازمانی',
    hero_title: 'گندامیت، فضای حرفه‌ای برای آموزش و جلسه آنلاین',
    hero_copy: 'با Gondameet می‌توانید اتاق‌های آنلاین با ظرفیت دلخواه بسازید، کلاس برگزار کنید، فایل و تخته سفید داشته باشید و جلسه‌های بزرگ را با پنل مدیریتی کنترل کنید.',
    view_plans: 'مشاهده پلن‌ها',
    features: 'امکانات سرویس',
    live_panel: 'نمای کنترل کلاس زنده',
    running: 'در حال اجرا',
    students: 'دانشجو',
    uptime: 'پایداری',
    moderators: 'مدیر',
    voice_attendance: 'کنترل صدا و حضور',
    secure_files: 'اشتراک فایل امن',
    whiteboard_chat: 'تخته سفید و چت',
    services_title: 'خدمات گندامیت',
    services_copy: 'برای مدرسه، آموزشگاه، شرکت و سازمان‌هایی که نیاز به جلسه آنلاین قابل مدیریت دارند.',
    service_class: 'کلاس آنلاین',
    service_class_copy: 'حضور و غیاب، گفتگوی کلاسی، ارسال فایل و تخته سفید برای آموزش زنده.',
    service_meeting: 'جلسه سازمانی',
    service_meeting_copy: 'اتاق‌های چندنفره با کنترل صدا، اشتراک صفحه و مدیریت شرکت‌کننده‌ها.',
    service_webinar: 'وبینار پرظرفیت',
    service_webinar_copy: 'ظرفیت قابل سفارش برای رویدادهای بزرگ، با پنل مدیریت و گزارش‌گیری.',
    service_storage: 'فایل‌استوریج امن',
    service_storage_copy: 'آپلود، بررسی و حذف فایل‌های ارسالی برای حفظ امنیت جلسه و کلاس.',
    plans_title: 'پلن‌های ظرفیت اتاق',
    plans_copy: 'پلن را انتخاب کنید، ظرفیت دلخواه را ثبت کنید و سرویس مطابق نیازتان آماده شود.',
    plan_team_copy: 'برای کلاس‌های کوچک، تیم‌ها و جلسات داخلی.',
    plan_business_copy: 'برای کلاس‌های بزرگ، وبینار و جلسه‌های سازمانی.',
    plan_enterprise_copy: 'برای سازمان‌های بزرگ با ظرفیت سفارشی و پشتیبانی اختصاصی.',
    order_team: 'سفارش Team',
    order_business: 'سفارش Business',
    order_enterprise: 'سفارش Enterprise',
    step_1: 'مرحله ۱',
    step_2: 'مرحله ۲',
    step_3: 'مرحله ۳',
    step_plan: 'انتخاب پلن',
    step_plan_copy: 'ظرفیت کلاس یا جلسه را بر اساس تعداد کاربران انتخاب کنید.',
    step_order: 'ثبت سفارش',
    step_order_copy: 'اطلاعات سازمان و ظرفیت دلخواه را وارد کنید تا درخواست ثبت شود.',
    step_delivery: 'تحویل سرویس',
    step_delivery_copy: 'اتاق‌ها، کاربران و پنل مدیریت بر اساس سفارش شما آماده می‌شود.',
    order_title: 'ثبت سفارش سرویس',
    order_copy: 'برای کلاس آنلاین، جلسه سازمانی یا وبینار ظرفیت مورد نیازتان را ثبت کنید.',
    option_team: 'Team - ظرفیت ۲۵ تا ۵۰',
    option_business: 'Business - ظرفیت ۱۰۰ تا ۲۵۰',
    option_enterprise: 'Enterprise - ظرفیت ۳۰۰ تا ۱۰۰۰',
    name_placeholder: 'نام و نام خانوادگی',
    work_email_placeholder: 'ایمیل کاری',
    phone_placeholder: 'شماره تماس',
    organization_placeholder: 'نام سازمان یا آموزشگاه',
    submit_order: 'ثبت سفارش',
    footer_copy: 'Gondameet برای برگزاری کلاس آنلاین، جلسه آنلاین، وبینار و مدیریت فایل‌های اشتراکی طراحی شده است.',
    quick_links: 'دسترسی سریع',
    use_cases: 'کاربردها',
};
i18nFallback.en.home = {
    site_name_fa: 'Gondameet',
    nav_services: 'Services',
    nav_plans: 'Plans',
    nav_order: 'Order',
    dashboard: 'Dashboard',
    start: 'Get started',
    eyebrow: 'Online meetings, virtual classrooms, and webinars',
    hero_title: 'Gondameet, a professional space for online learning and meetings',
    hero_copy: 'With Gondameet you can create online rooms with custom capacity, run classes, share files and whiteboards, and control large sessions from an admin panel.',
    view_plans: 'View plans',
    features: 'Service features',
    live_panel: 'Live class control',
    running: 'Running',
    students: 'Students',
    uptime: 'Uptime',
    moderators: 'Moderators',
    voice_attendance: 'Voice and attendance control',
    secure_files: 'Secure file sharing',
    whiteboard_chat: 'Whiteboard and chat',
    services_title: 'Gondameet services',
    services_copy: 'For schools, institutes, companies, and organizations that need manageable online meetings.',
    service_class: 'Online classes',
    service_class_copy: 'Attendance, class chat, file sharing, and whiteboard for live teaching.',
    service_meeting: 'Business meetings',
    service_meeting_copy: 'Multi-user rooms with voice control, screen sharing, and participant management.',
    service_webinar: 'High-capacity webinars',
    service_webinar_copy: 'Orderable capacity for large events, with admin control and reporting.',
    service_storage: 'Secure file storage',
    service_storage_copy: 'Upload, review, and remove shared files to protect meetings and classes.',
    plans_title: 'Room capacity plans',
    plans_copy: 'Choose a plan, enter your desired capacity, and receive a service tailored to your needs.',
    plan_team_copy: 'For small classes, teams, and internal meetings.',
    plan_business_copy: 'For larger classes, webinars, and business sessions.',
    plan_enterprise_copy: 'For large organizations with custom capacity and dedicated support.',
    order_team: 'Order Team',
    order_business: 'Order Business',
    order_enterprise: 'Order Enterprise',
    step_1: 'Step 1',
    step_2: 'Step 2',
    step_3: 'Step 3',
    step_plan: 'Choose a plan',
    step_plan_copy: 'Select class or meeting capacity based on your users.',
    step_order: 'Place an order',
    step_order_copy: 'Enter organization details and desired capacity to register the request.',
    step_delivery: 'Service delivery',
    step_delivery_copy: 'Rooms, users, and admin panel are prepared based on your order.',
    order_title: 'Order service',
    order_copy: 'Register the capacity you need for an online class, business meeting, or webinar.',
    option_team: 'Team - capacity 25 to 50',
    option_business: 'Business - capacity 100 to 250',
    option_enterprise: 'Enterprise - capacity 300 to 1000',
    name_placeholder: 'Full name',
    work_email_placeholder: 'Work email',
    phone_placeholder: 'Phone number',
    organization_placeholder: 'Organization or institute',
    submit_order: 'Submit order',
    footer_copy: 'Gondameet is designed for online classes, online meetings, webinars, and shared file management.',
    quick_links: 'Quick links',
    use_cases: 'Use cases',
};
i18nFallback.de = {
    ...i18nFallback.en,
    join_room: 'Raum betreten', create_room: 'Neuen Raum erstellen', leave_room: 'Raum verlassen', participants: 'Teilnehmende', chat: 'Chat', whiteboard: 'Whiteboard', mic_on: 'Mikrofon einschalten', mic_off: 'Mikrofon stummschalten', screen_share: 'Bildschirm teilen', settings: 'Einstellungen',
    empty_states: { no_channels: 'Noch keine Kanäle', create_channel_hint: 'Erstelle oben einen Kanal, um loszulegen', select_voice_channel: 'Sprachkanal auswählen', select_voice_channel_hint: 'Klicke auf einen Kanal, um beizutreten und zu sprechen', no_users: 'Noch ist niemand hier', invite_users: 'Lade Freunde zum Beitreten ein' },
    system_messages: { user_joined: 'Benutzer ist der Sitzung beigetreten', user_left: 'Benutzer hat die Sitzung verlassen', joined_room: 'Du bist {{room}} beigetreten', left_room: 'Du hast {{room}} verlassen', connected: 'Verbunden', reconnecting: 'Verbindung wird wiederhergestellt...', voice_connected: 'Audio verbunden', connecting: 'Verbindung wird hergestellt...', voice_disconnected: 'Audio getrennt', connection_failed: 'Verbindung fehlgeschlagen', connection_closed: 'Verbindung geschlossen', mic_denied: 'Mikrofonzugriff wurde verweigert' },
    login_subtitle: 'Anmelden und mit Freunden sprechen', username: 'E-Mail', password: 'Passwort', username_placeholder: 'E-Mail eingeben', password_placeholder: 'Passwort eingeben', login: 'Anmelden', register: 'Registrieren', register_title: 'Konto erstellen', register_subtitle: 'Gib deine E-Mail ein und starte', register_username_placeholder: 'E-Mail eingeben', register_password_placeholder: 'Passwort wählen', create_account: 'Konto erstellen', no_account: 'Noch kein Konto?', has_account: 'Schon ein Konto?',
    rooms_title: 'Meetingräume', rooms_subtitle: 'Wähle einen Raum und betrete den Sprachbereich', rooms: 'Räume', room_public: 'Öffentlicher Raum', room_public_desc: 'Für alltägliche Gespräche', room_meeting_1: 'Meetingraum 1', room_meeting_1_desc: 'Für Arbeitsbesprechungen', room_test: 'Testraum', room_test_desc: 'Zum Prüfen von Audio und Verbindung', new_room: 'Neuer Raum', active_room: 'Aktiver Raum', channel_name_placeholder: 'Neuer Kanalname...', logout: 'Abmelden', room_entering: 'Betritt:', meeting_chat: 'Meeting-Chat', chat_hint: 'Nachrichten werden nur in dieser Sitzung angezeigt', close_chat: 'Chat schließen', message_placeholder: 'Nachricht schreiben...', send: 'Senden', send_file: '📎 Datei senden',
    shared_viewing: 'Gemeinsame Ansicht', pen: 'Stift', eraser: 'Radierer', clear: 'Löschen', save: 'Speichern', close: 'Schließen', admin_panel: 'Adminbereich', users: 'Benutzer', system_settings: 'Systemeinstellungen', admin_dashboard: 'Admin-Dashboard', admin_subtitle: 'Benutzer, Räume und Systemfunktionen verwalten', system_status_active: 'Systemstatus: aktiv', user_management: 'Benutzerverwaltung', user_management_hint: 'Benutzer auflisten, erstellen, bearbeiten und löschen', create: 'Erstellen', role: 'Rolle', status: 'Status', actions: 'Aktionen', admin: 'Admin', user: 'Benutzer', active: 'Aktiv', edit: 'Bearbeiten', delete: 'Löschen', room_management: 'Raumverwaltung', room_management_hint: 'Aktive Räume erstellen, löschen und anzeigen', active_users_2: '2 aktive Benutzer', active_users_1: '1 aktiver Benutzer', enable_camera: 'Kamera aktivieren', enable_file_sharing: 'Dateifreigabe aktivieren', stable: 'Stabil', language: 'Sprache',
    me: 'Du', upload_uploading: 'Wird hochgeladen...', upload_uploaded: 'Hochgeladen', upload_failed: 'Fehlgeschlagen', download: 'Herunterladen', file_image: 'Bild', file_general: 'Datei', whiteboard_cleared: 'Whiteboard gelöscht', save_demo: 'Speichern ist derzeit nur UI', users_present: '{{count}} Benutzer anwesend', joining_channel: 'Kanal wird betreten...', leave_channel: 'Kanal verlassen', camera: '📷 Kamera', camera_off: 'Kamera ausschalten', camera_denied: 'Kamerazugriff ist nicht möglich', your_camera: 'Deine Kamera', remote_video: 'Remote-Video', remote_video_hint: 'Wenn ein Videostream empfangen wird, erscheint er hier', sensitivity: 'Empfindlichkeit', ptt: 'Push-to-talk: {{state}}', enabled: 'Ein', disabled: 'Aus', ptt_hint: 'Leertaste zum Sprechen halten', your_screen: 'Dein Bildschirm', sharing_screen_named: '{{user}} teilt den Bildschirm', sharing_screen_unknown: 'Jemand teilt den Bildschirm', click_to_view: 'Zum Anzeigen klicken', stop_sharing: 'Teilen beenden', connecting_screen_share: 'Verbindung zur Bildschirmfreigabe...', mic_blocked_title: 'Mikrofon blockiert', mic_blocked_hint: 'Klicke auf das Schloss in der Adressleiste, aktiviere den Mikrofonzugriff und lade die Seite neu.'
};
i18nFallback.ru = {
    ...i18nFallback.en,
    join_room: 'Войти в комнату', create_room: 'Создать комнату', leave_room: 'Выйти из комнаты', participants: 'Участники', chat: 'Чат', whiteboard: 'Доска', mic_on: 'Включить микрофон', mic_off: 'Выключить микрофон', screen_share: 'Демонстрация экрана', settings: 'Настройки',
    empty_states: { no_channels: 'Каналов пока нет', create_channel_hint: 'Создайте канал выше, чтобы начать', select_voice_channel: 'Выберите голосовой канал', select_voice_channel_hint: 'Нажмите на канал, чтобы войти и начать разговор', no_users: 'Здесь пока никого нет', invite_users: 'Пригласите друзей присоединиться' },
    system_messages: { user_joined: 'Пользователь вошел в встречу', user_left: 'Пользователь покинул встречу', joined_room: 'Вы вошли в {{room}}', left_room: 'Вы вышли из {{room}}', connected: 'Подключено', reconnecting: 'Повторное подключение...', voice_connected: 'Голос подключен', connecting: 'Подключение...', voice_disconnected: 'Голос отключен', connection_failed: 'Не удалось подключиться', connection_closed: 'Соединение закрыто', mic_denied: 'Доступ к микрофону запрещен' },
    login_subtitle: 'Войдите и общайтесь с друзьями', username: 'Email', password: 'Пароль', username_placeholder: 'Введите email', password_placeholder: 'Введите пароль', login: 'Войти', register: 'Зарегистрироваться', register_title: 'Создать аккаунт', register_subtitle: 'Введите email и начните', register_username_placeholder: 'Введите email', register_password_placeholder: 'Выберите пароль', create_account: 'Создать аккаунт', no_account: 'Нет аккаунта?', has_account: 'Уже есть аккаунт?',
    rooms_title: 'Комнаты встреч', rooms_subtitle: 'Выберите комнату и войдите в голосовое пространство', rooms: 'Комнаты', room_public: 'Общая комната', room_public_desc: 'Для повседневных разговоров', room_meeting_1: 'Комната встречи 1', room_meeting_1_desc: 'Для рабочих встреч', room_test: 'Тестовая комната', room_test_desc: 'Для проверки звука и подключения', new_room: 'Новая комната', active_room: 'Активная комната', channel_name_placeholder: 'Название нового канала...', logout: 'Выйти', room_entering: 'Вход в:', meeting_chat: 'Чат встречи', chat_hint: 'Сообщения видны только в этой сессии', close_chat: 'Закрыть чат', message_placeholder: 'Напишите сообщение...', send: 'Отправить', send_file: '📎 Отправить файл',
    shared_viewing: 'Совместный просмотр', pen: 'Перо', eraser: 'Ластик', clear: 'Очистить', save: 'Сохранить', close: 'Закрыть', admin_panel: 'Панель администратора', users: 'Пользователи', system_settings: 'Системные настройки', admin_dashboard: 'Панель управления', admin_subtitle: 'Управление пользователями, комнатами и функциями системы', system_status_active: 'Статус системы: активно', user_management: 'Управление пользователями', user_management_hint: 'Список, создание, редактирование и удаление пользователей', create: 'Создать', role: 'Роль', status: 'Статус', actions: 'Действия', admin: 'Администратор', user: 'Пользователь', active: 'Активен', edit: 'Редактировать', delete: 'Удалить', room_management: 'Управление комнатами', room_management_hint: 'Создание, удаление и просмотр активных комнат', active_users_2: '2 активных пользователя', active_users_1: '1 активный пользователь', enable_camera: 'Включить камеру', enable_file_sharing: 'Включить обмен файлами', stable: 'Стабильно', language: 'Язык',
    me: 'Вы', upload_uploading: 'Загрузка...', upload_uploaded: 'Загружено', upload_failed: 'Ошибка', download: 'Скачать', file_image: 'Изображение', file_general: 'Файл', whiteboard_cleared: 'Доска очищена', save_demo: 'Сохранение пока только в интерфейсе', users_present: '{{count}} пользователей онлайн', joining_channel: 'Вход в канал...', leave_channel: 'Покинуть канал', camera: '📷 Камера', camera_off: 'Выключить камеру', camera_denied: 'Доступ к камере недоступен', your_camera: 'Ваша камера', remote_video: 'Видео участников', remote_video_hint: 'Если видеопоток будет получен, он появится здесь', sensitivity: 'Чувствительность', ptt: 'Нажмите для разговора: {{state}}', enabled: 'Вкл', disabled: 'Выкл', ptt_hint: 'Удерживайте пробел, чтобы говорить', your_screen: 'Ваш экран', sharing_screen_named: '{{user}} демонстрирует экран', sharing_screen_unknown: 'Кто-то демонстрирует экран', click_to_view: 'Нажмите для просмотра', stop_sharing: 'Остановить показ', connecting_screen_share: 'Подключение к демонстрации экрана...', mic_blocked_title: 'Микрофон заблокирован', mic_blocked_hint: 'Нажмите на значок замка в адресной строке, разрешите доступ к микрофону и перезагрузите страницу.'
};

async function loadLang(lang) {
    currentLang = ['fa', 'en', 'de', 'ru'].includes(lang) ? lang : 'fa';
    localStorage.setItem('gondameet.lang', currentLang);
    translations = i18nFallback[currentLang] || i18nFallback.fa;

    try {
        const response = await fetch(`/i18n/${currentLang}.json`, { cache: 'no-store' });
        if (response.ok) translations = deepMerge(i18nFallback[currentLang] || i18nFallback.fa, await response.json());
    } catch (_) {
        translations = i18nFallback[currentLang] || i18nFallback.fa;
    }

    applyDirection();
    applyTranslations();
}

function deepMerge(base, override) {
    const result = { ...base };
    Object.entries(override || {}).forEach(([key, value]) => {
        result[key] = value && typeof value === 'object' && !Array.isArray(value)
            ? deepMerge(base[key] || {}, value)
            : value;
    });
    return result;
}

function t(key, vars = {}) {
    const value = key.split('.').reduce((acc, part) => acc && acc[part], translations) ??
        key.split('.').reduce((acc, part) => acc && acc[part], i18nFallback.fa) ??
        key;

    if (typeof value !== 'string') return key;
    return value.replace(/\{\{(\w+)\}\}/g, (_, name) => vars[name] ?? '');
}

function applyTranslations(root = document) {
    document.title = t('brand');
    root.querySelectorAll('[data-i18n]').forEach(el => {
        el.textContent = t(el.dataset.i18n);
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    root.querySelectorAll('[data-i18n-title]').forEach(el => {
        el.title = t(el.dataset.i18nTitle);
    });
    const switcher = document.getElementById('language-switcher');
    if (switcher) switcher.value = currentLang;
    updateMuteUI();
    updateCameraUI();
    updateScreenShareUI();
    if (currentRoom) {
        const roomName = t(currentRoom);
        const activeRoom = document.getElementById('active-room-name');
        const sidebarRoom = document.getElementById('sidebar-room-name');
        if (activeRoom) activeRoom.textContent = roomName;
        if (sidebarRoom) sidebarRoom.textContent = roomName;
    }
    renderMeetingChat();
    renderRoomParticipants();
}

function applyDirection() {
    const dir = currentLang === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = currentLang;
    document.documentElement.dir = dir;
    document.body.dir = dir;
    document.body.style.direction = dir;
    document.body.style.textAlign = dir === 'rtl' ? 'right' : 'left';
    applyAdminDirection(dir);
}

function initGlobalShellControls() {
    document.body.classList.toggle('has-admin-dashboard', !!document.getElementById('admin-dashboard'));
}

function applyAdminDirection(dir) {
    const dashboard = document.getElementById('admin-dashboard');
    if (!dashboard) return;

    dashboard.dir = dir;
    dashboard.classList.toggle('admin-ltr', dir === 'ltr');
    dashboard.classList.toggle('admin-rtl', dir === 'rtl');
}

function showAdminPage(page) {
    document.querySelectorAll('[data-admin-page]').forEach(section => {
        section.classList.toggle('hidden', section.dataset.adminPage !== page);
    });
    document.querySelectorAll('[data-admin-nav]').forEach(button => {
        const active = button.dataset.adminNav === page;
        button.className = `admin-nav-item w-full text-right px-3 py-2 rounded-lg transition ${active ? 'bg-vc-accent/20 text-vc-accent' : 'hover:bg-vc-hover text-vc-text'}`;
    });
}

async function addAdminUser(event) {
    event.preventDefault();
    const email = document.getElementById('admin-new-username');
    const password = document.getElementById('admin-new-password');
    const role = document.getElementById('admin-new-role');
    const status = document.getElementById('admin-new-status');
    if (!email || !password || !role || !status) return;

    await adminJSON('/admin/api/users', {
        method: 'POST',
        body: JSON.stringify({
            email: email.value,
            password: password.value,
            role: role.value,
            status: status.value,
        }),
    });

    event.target.reset();
    loadAdminUsers();
}

function initAdminUserControls() {
    const table = document.getElementById('admin-users-table');
    if (!table) return;

    table.addEventListener('click', async event => {
        const row = event.target.closest('[data-admin-user-id]');
        if (!row || !table.contains(row)) return;

        if (event.target.closest('[data-admin-delete-user]')) {
            const id = row.dataset.adminUserId;
            await adminJSON(`/admin/api/users/${id}`, { method: 'DELETE' });
            row.remove();
            updateAdminUsersEmptyState();
            return;
        }

        if (event.target.closest('[data-admin-save-user]')) {
            const id = row.dataset.adminUserId;
            await adminJSON(`/admin/api/users/${id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    username: row.querySelector('[data-admin-user-username]')?.value || '',
                    email: row.querySelector('[data-admin-user-email]')?.value || '',
                    role: row.querySelector('[data-admin-user-role]')?.value || 'user',
                    status: row.querySelector('[data-admin-user-status]')?.value || 'active',
                }),
            });
            loadAdminUsers();
        }
    });

    loadAdminUsers();
}

async function loadAdminUsers() {
    const table = document.getElementById('admin-users-table');
    if (!table) return;

    try {
        const data = await adminJSON('/admin/api/users');
        const users = data.users || [];
        table.querySelectorAll('[data-admin-user-id]').forEach(row => row.remove());
        users.forEach(user => table.append(renderAdminUserRow(user)));
        document.getElementById('admin-users-count').textContent = `${users.length} کاربر ثبت‌شده در دیتابیس`;
        updateAdminUsersEmptyState();
    } catch (err) {
        document.getElementById('admin-users-count').textContent = 'خطا در دریافت کاربران';
    }
}

function renderAdminUserRow(user) {
    const row = document.createElement('tr');
    row.dataset.adminUserId = user.id;
    row.innerHTML = `
        <td class="p-3">
            <input data-admin-user-email type="email" value="${escapeHTML(user.email || '')}" class="w-full min-w-48 rounded-md border border-vc-border bg-vc-bg px-2 py-1 focus:outline-none focus:border-vc-accent">
        </td>
        <td class="p-3">
            <select data-admin-user-role class="rounded-md border border-vc-border bg-vc-bg px-2 py-1 focus:outline-none focus:border-vc-accent">
                <option value="user" ${user.role === 'user' ? 'selected' : ''}>کاربر</option>
                <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>مدیر</option>
            </select>
        </td>
        <td class="p-3">
            <select data-admin-user-status class="rounded-md border border-vc-border bg-vc-bg px-2 py-1 focus:outline-none focus:border-vc-accent">
                <option value="active" ${user.status !== 'blocked' ? 'selected' : ''}>فعال</option>
                <option value="blocked" ${user.status === 'blocked' ? 'selected' : ''}>مسدود</option>
            </select>
        </td>
        <td class="p-3 text-vc-muted">
            <input data-admin-user-username type="text" value="${escapeHTML(user.username || '')}" class="w-full min-w-32 rounded-md border border-vc-border bg-vc-bg px-2 py-1 text-vc-text focus:outline-none focus:border-vc-accent">
        </td>
        <td class="p-3 space-x-2 space-x-reverse">
            <button type="button" data-admin-save-user class="px-3 py-1.5 rounded bg-vc-channel hover:bg-vc-hover">ذخیره</button>
            <button type="button" data-admin-delete-user class="px-3 py-1.5 rounded bg-vc-red/20 text-vc-red">حذف</button>
        </td>
    `;
    return row;
}

function updateAdminUsersEmptyState() {
    const table = document.getElementById('admin-users-table');
    const emptyState = document.getElementById('admin-users-empty-state');
    if (!table || !emptyState) return;

    emptyState.classList.toggle('hidden', !!table.querySelector('[data-admin-user-id]'));
}

function addAdminMockRoom(event) {
    event.preventDefault();
    const input = document.getElementById('admin-new-room');
    const grid = document.getElementById('admin-room-grid');
    if (!input || !grid) return;

    document.getElementById('admin-rooms-empty-state')?.remove();

    const card = document.createElement('div');
    card.className = 'admin-room-card rounded-lg bg-vc-sidebar border border-vc-border p-4';
    card.innerHTML = `
        <div class="font-medium">${escapeHTML(input.value)}</div>
        <div class="text-xs text-vc-muted mt-1">۰ شرکت‌کننده</div>
        <div class="mt-3 text-sm text-vc-muted">بدون شرکت‌کننده</div>
        <button type="button" data-admin-delete-room class="mt-4 px-3 py-1.5 rounded bg-vc-red/20 text-vc-red text-sm">حذف</button>
    `;
    grid.prepend(card);
    event.target.reset();
}

function initAdminRoomControls() {
    const grid = document.getElementById('admin-room-grid');
    if (!grid) return;

    grid.addEventListener('click', event => {
        const deleteButton = event.target.closest('[data-admin-delete-room]');
        if (!deleteButton || !grid.contains(deleteButton)) return;

        deleteButton.closest('.admin-room-card')?.remove();
        renderAdminRoomsEmptyState();
    });
}

function renderAdminRoomsEmptyState() {
    const grid = document.getElementById('admin-room-grid');
    if (!grid || grid.querySelector('.admin-room-card')) return;

    const emptyState = document.createElement('div');
    emptyState.id = 'admin-rooms-empty-state';
    emptyState.className = 'md:col-span-3 rounded-lg border border-dashed border-vc-border bg-vc-sidebar p-6 text-center text-sm text-vc-muted';
    emptyState.textContent = 'اتاقی برای نمایش وجود ندارد.';
    grid.append(emptyState);
}

function initAdminModerationControls() {
    if (!document.getElementById('admin-dashboard')) return;

    initAdminSessionControls();
    initAdminFileControls();
    initAdminChatControls();
}

function initAdminSessionControls() {
    const table = document.getElementById('admin-session-table');
    const search = document.getElementById('admin-session-search');
    const roomFilter = document.getElementById('admin-session-room-filter');
    const statusFilter = document.getElementById('admin-session-status-filter');
    const clearFilters = document.getElementById('admin-session-clear-filters');
    if (!table) return;

    const applyFilters = () => {
        const query = (search?.value || '').trim().toLowerCase();
        const room = roomFilter?.value || '';
        const status = statusFilter?.value || '';
        let visibleCount = 0;

        table.querySelectorAll('.admin-session-row').forEach(row => {
            const haystack = [
                row.dataset.room,
                row.dataset.user,
                row.dataset.mic,
                row.dataset.share,
                row.dataset.status,
            ].join(' ').toLowerCase();
            const matchesQuery = !query || haystack.includes(query);
            const matchesRoom = !room || row.dataset.room === room;
            const matchesStatus = !status || [row.dataset.mic, row.dataset.share, row.dataset.status].includes(status);
            const visible = matchesQuery && matchesRoom && matchesStatus;
            row.classList.toggle('hidden', !visible);
            if (visible) visibleCount += 1;
        });

        document.getElementById('admin-sessions-empty-state')?.classList.toggle('hidden', visibleCount !== 0);
    };

    [search, roomFilter, statusFilter].forEach(control => {
        if (control) control.addEventListener('input', applyFilters);
    });
    clearFilters?.addEventListener('click', () => {
        if (search) search.value = '';
        if (roomFilter) roomFilter.value = '';
        if (statusFilter) statusFilter.value = '';
        applyFilters();
    });

    table.addEventListener('click', event => {
        const row = event.target.closest('.admin-session-row');
        if (!row || !table.contains(row)) return;

        if (event.target.closest('[data-admin-mute-session]')) {
            const button = event.target.closest('[data-admin-mute-session]');
            const micCell = row.querySelector('[data-admin-session-mic]');
            const willMute = row.dataset.mic !== 'قطع';
            row.dataset.mic = willMute ? 'قطع' : 'روشن';
            if (micCell) {
                micCell.textContent = row.dataset.mic;
                micCell.className = `p-3 ${willMute ? 'text-vc-red' : 'text-vc-green'}`;
                micCell.dataset.adminSessionMic = '';
            }
            if (button) {
                button.textContent = willMute ? 'اتصال صدا' : 'قطع صدا';
                button.className = `px-3 py-1.5 rounded text-xs ${willMute ? 'bg-vc-green/20 text-vc-green' : 'bg-vc-yellow/20 text-vc-yellow'}`;
            }
            applyFilters();
        }

        if (event.target.closest('[data-admin-kick-session]')) {
            row.remove();
            applyFilters();
        }
    });

    table.querySelectorAll('.admin-session-row').forEach(row => {
        const button = row.querySelector('[data-admin-mute-session]');
        if (button && row.dataset.mic === 'قطع') {
            button.textContent = 'اتصال صدا';
            button.className = 'px-3 py-1.5 rounded bg-vc-green/20 text-vc-green text-xs';
        }
    });
    applyFilters();
}

function initAdminFileControls() {
    const table = document.getElementById('admin-files-table');
    if (!table) return;

    table.addEventListener('click', event => {
        const viewButton = event.target.closest('[data-admin-view-file]');
        if (viewButton && table.contains(viewButton)) {
            showAdminFileReview(viewButton.closest('.admin-file-row'));
            return;
        }

        const deleteButton = event.target.closest('[data-admin-delete-file]');
        if (!deleteButton || !table.contains(deleteButton)) return;

        const row = deleteButton.closest('.admin-file-row');
        const id = row?.dataset.fileId;
        if (id) {
            adminJSON(`/admin/api/files/${id}`, { method: 'DELETE' }).catch(() => {});
        }
        row?.remove();
        renderAdminTableEmptyState(table, '.admin-file-row', 'admin-files-empty-state');
    });

    loadAdminFiles();
}

function showAdminFileReview(row) {
    if (!row) return;

    const existing = document.getElementById('admin-file-review-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'admin-file-review-modal';
    modal.className = 'fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4';
    modal.innerHTML = `
        <div class="w-full max-w-xl rounded-lg border border-vc-border bg-vc-sidebar p-5 shadow-2xl">
            <div class="flex items-center justify-between gap-4 border-b border-vc-border pb-3">
                <div>
                    <h2 class="font-semibold">بررسی امنیت فایل</h2>
                    <p class="mt-1 text-xs text-vc-muted">مشاهده متادیتا و وضعیت فایل پیش از تأیید یا حذف</p>
                </div>
                <button type="button" data-admin-close-file-review class="rounded-lg bg-vc-channel px-3 py-1.5 text-sm hover:bg-vc-hover">بستن</button>
            </div>
            <div class="mt-4 grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
                <div class="rounded-lg bg-vc-bg/70 p-3"><div class="text-vc-muted">نام فایل</div><div class="mt-1 font-medium">${escapeHTML(row.dataset.fileName || '-')}</div></div>
                <div class="rounded-lg bg-vc-bg/70 p-3"><div class="text-vc-muted">نوع</div><div class="mt-1 font-medium">${escapeHTML(row.dataset.fileType || '-')}</div></div>
                <div class="rounded-lg bg-vc-bg/70 p-3"><div class="text-vc-muted">اتاق</div><div class="mt-1 font-medium">${escapeHTML(row.dataset.fileRoom || '-')}</div></div>
                <div class="rounded-lg bg-vc-bg/70 p-3"><div class="text-vc-muted">ارسال‌کننده</div><div class="mt-1 font-medium">${escapeHTML(row.dataset.fileSender || '-')}</div></div>
                <div class="rounded-lg bg-vc-bg/70 p-3"><div class="text-vc-muted">وضعیت</div><div class="mt-1 font-medium">${escapeHTML(row.dataset.fileStatus || '-')}</div></div>
                <div class="rounded-lg bg-vc-bg/70 p-3"><div class="text-vc-muted">ریسک امنیتی</div><div class="mt-1 font-medium">${escapeHTML(row.dataset.fileRisk || '-')}</div></div>
            </div>
            <div class="mt-4 rounded-lg border border-dashed border-vc-border bg-vc-bg/50 p-3 text-sm text-vc-muted">
                ${renderAdminFilePreview(row)}
            </div>
            <div class="mt-4 flex flex-wrap gap-2">
                <a href="${escapeHTML(row.dataset.fileUrl || '#')}" target="_blank" rel="noopener" class="rounded-lg bg-vc-accent px-4 py-2 text-sm text-white hover:bg-vc-accent/80">باز کردن فایل</a>
                <a href="${escapeHTML(row.dataset.fileUrl || '#')}" download="${escapeHTML(row.dataset.fileName || 'file')}" class="rounded-lg bg-vc-channel px-4 py-2 text-sm hover:bg-vc-hover">دانلود امن</a>
            </div>
        </div>
    `;
    modal.addEventListener('click', event => {
        if (event.target === modal || event.target.closest('[data-admin-close-file-review]')) {
            modal.remove();
        }
    });
    document.body.append(modal);
}

async function loadAdminFiles() {
    const table = document.getElementById('admin-files-table');
    if (!table) return;

    try {
        const data = await adminJSON('/admin/api/files');
        const files = data.files || [];
        table.querySelectorAll('.admin-file-row').forEach(row => row.remove());
        files.forEach(file => table.append(renderAdminFileRow(file)));
        renderAdminTableEmptyState(table, '.admin-file-row', 'admin-files-empty-state');
    } catch (_) {
        renderAdminTableEmptyState(table, '.admin-file-row', 'admin-files-empty-state');
    }
}

function renderAdminFileRow(file) {
    const row = document.createElement('tr');
    row.className = 'admin-file-row';
    row.dataset.fileId = file.id;
    row.dataset.fileName = file.original_name || '-';
    row.dataset.fileType = file.mime_type || 'نامشخص';
    row.dataset.fileRoom = file.room_name || '-';
    row.dataset.fileSender = file.sender_name || '-';
    row.dataset.fileStatus = file.status || 'uploaded';
    row.dataset.fileRisk = file.risk || 'در انتظار بررسی';
    row.dataset.fileUrl = file.download_url || '';
    row.innerHTML = `
        <td class="p-3">${escapeHTML(file.original_name || '-')}</td>
        <td class="p-3">${escapeHTML(file.mime_type || 'نامشخص')}</td>
        <td class="p-3">${escapeHTML(file.room_name || '-')}</td>
        <td class="p-3">${escapeHTML(file.sender_name || '-')}</td>
        <td class="p-3 ${String(file.risk || '').includes('پرخطر') ? 'text-vc-red' : String(file.risk || '').includes('بررسی') ? 'text-vc-yellow' : 'text-vc-green'}">${escapeHTML(file.risk || 'کم')}</td>
        <td class="p-3 space-x-2 space-x-reverse">
            <button type="button" data-admin-view-file class="px-3 py-1.5 rounded bg-vc-channel hover:bg-vc-hover">مشاهده</button>
            <button type="button" data-admin-delete-file class="px-3 py-1.5 rounded bg-vc-red/20 text-vc-red">حذف</button>
        </td>
    `;
    return row;
}

function renderAdminFilePreview(row) {
    const url = row.dataset.fileUrl || '';
    const type = row.dataset.fileType || '';
    const name = row.dataset.fileName || 'file';
    if (!url) return '<div class="p-5 text-center">لینک فایل در دسترس نیست.</div>';
    if (type.startsWith('image/')) {
        return `<img src="${escapeHTML(url)}" alt="${escapeHTML(name)}" class="max-h-80 w-full rounded-lg object-contain">`;
    }
    if (type === 'application/pdf') {
        return `<iframe src="${escapeHTML(url)}" title="${escapeHTML(name)}" class="h-80 w-full rounded-lg bg-white"></iframe>`;
    }
    if (type.startsWith('text/')) {
        return `<iframe src="${escapeHTML(url)}" title="${escapeHTML(name)}" class="h-60 w-full rounded-lg bg-white"></iframe>`;
    }
    return '<div class="p-5 text-center">برای این نوع فایل پیش‌نمایش امن مستقیم وجود ندارد. از دانلود امن یا باز کردن فایل استفاده کنید.</div>';
}

function initAdminChatControls() {
    const list = document.getElementById('admin-chat-list');
    const search = document.getElementById('admin-chat-search');
    if (!list) return;

    const applyFilter = () => {
        const query = (search?.value || '').trim().toLowerCase();
        let visibleCount = 0;

        list.querySelectorAll('.admin-chat-message').forEach(message => {
            const haystack = [
                message.dataset.room,
                message.dataset.user,
                message.dataset.message,
            ].join(' ').toLowerCase();
            const visible = !query || haystack.includes(query);
            message.classList.toggle('hidden', !visible);
            if (visible) visibleCount += 1;
        });

        document.getElementById('admin-chat-empty-state')?.classList.toggle('hidden', visibleCount !== 0);
    };

    search?.addEventListener('input', applyFilter);
    list.addEventListener('click', event => {
        const markButton = event.target.closest('[data-admin-mark-message]');
        if (markButton && list.contains(markButton)) {
            const message = markButton.closest('.admin-chat-message');
            const marked = !message.classList.contains('border-vc-yellow');
            message.classList.toggle('border', marked);
            message.classList.toggle('border-vc-yellow', marked);
            message.classList.toggle('bg-vc-yellow/10', marked);
            markButton.textContent = marked ? 'برداشتن نشانه' : 'نشانه‌گذاری';
            markButton.className = `mt-3 px-3 py-1.5 rounded text-xs ${marked ? 'bg-vc-yellow/20 text-vc-yellow' : 'bg-vc-channel hover:bg-vc-hover'}`;
            return;
        }

        const deleteButton = event.target.closest('[data-admin-delete-message]');
        if (!deleteButton || !list.contains(deleteButton)) return;

        deleteButton.closest('.admin-chat-message')?.remove();
        applyFilter();
    });

    applyFilter();
}

function initHomePlanControls() {
    const planSelect = document.getElementById('home-plan-select');
    if (!planSelect) return;

    document.querySelectorAll('[data-plan-select]').forEach(link => {
        link.addEventListener('click', () => {
            planSelect.value = link.dataset.planSelect;
        });
    });
}

function renderAdminTableEmptyState(container, rowSelector, emptyStateId) {
    const emptyState = document.getElementById(emptyStateId);
    if (!emptyState) return;

    emptyState.classList.toggle('hidden', !!container.querySelector(rowSelector));
}

async function adminJSON(url, options = {}) {
    const response = await fetch(url, {
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'request failed');
    return data;
}

async function applyAdminBranding(event) {
    event.preventDefault();
    syncAdminBrandName();
    const themeColor = document.getElementById('admin-theme-color')?.value || '#7c5cfc';
    applyAdminThemeColor(themeColor);

    await adminJSON('/admin/api/settings', {
        method: 'POST',
        body: JSON.stringify({
            brand_name: document.getElementById('admin-brand-name')?.value.trim() || 'Gondameet',
            theme_color: themeColor,
        }),
    });
}

function syncAdminBrandName() {
    const name = document.getElementById('admin-brand-name')?.value.trim() || 'Gondameet';

    const sidebarName = document.getElementById('admin-app-name-preview');
    const brandTitle = document.getElementById('admin-brand-title-preview');
    if (sidebarName) sidebarName.textContent = name;
    if (brandTitle) brandTitle.textContent = name;

    if (!document.getElementById('admin-brand-logo-box')?.querySelector('img')) {
        setAdminBrandInitial(name);
    }
}

function initAdminBrandingControls() {
    if (!document.getElementById('admin-dashboard')) return;

    const nameInput = document.getElementById('admin-brand-name');
    const colorInput = document.getElementById('admin-theme-color');
    if (nameInput) {
        nameInput.addEventListener('input', syncAdminBrandName);
        syncAdminBrandName();
    }
    if (colorInput) {
        colorInput.addEventListener('input', () => applyAdminThemeColor(colorInput.value));
    }
    loadAdminSettings();
}

async function loadAdminSettings() {
    try {
        const data = await adminJSON('/admin/api/settings');
        const settings = data.settings || {};
        const nameInput = document.getElementById('admin-brand-name');
        const colorInput = document.getElementById('admin-theme-color');
        if (nameInput && settings.brand_name) nameInput.value = settings.brand_name;
        if (colorInput && settings.theme_color) colorInput.value = settings.theme_color;
        syncAdminBrandName();
        applyAdminThemeColor(settings.theme_color || '#7c5cfc');
    } catch (_) {
        applyAdminThemeColor(document.getElementById('admin-theme-color')?.value || '#7c5cfc');
    }
}

function applyAdminThemeColor(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color || '')) return;
    document.documentElement.style.setProperty('--vc-admin-accent', color);
}

function handleAdminBrandFile(event, type) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    previewAdminBrandFile(file, type);
    event.target.value = '';
}

function handleAdminBrandDrop(event, type) {
    event.preventDefault();
    event.currentTarget.classList.remove('border-vc-accent', 'bg-vc-accent/10');
    const file = event.dataTransfer.files && event.dataTransfer.files[0];
    if (!file) return;
    previewAdminBrandFile(file, type);
}

function previewAdminBrandFile(file, type) {
    if (!file.type.startsWith('image/') && !file.name.toLowerCase().endsWith('.ico')) return;

    const url = URL.createObjectURL(file);
    const name = document.getElementById('admin-brand-name')?.value.trim() || 'Gondameet';
    const imageMarkup = `<img src="${url}" alt="${escapeHTML(name)}" class="h-full w-full rounded-lg object-cover">`;

    if (type === 'logo') {
        const sidebarLogo = document.getElementById('admin-logo-preview');
        const uploadPreview = document.getElementById('admin-logo-upload-preview');
        const brandLogo = document.getElementById('admin-brand-logo-box');
        if (sidebarLogo) sidebarLogo.innerHTML = imageMarkup;
        if (uploadPreview) uploadPreview.innerHTML = imageMarkup;
        if (brandLogo) brandLogo.innerHTML = imageMarkup;
        return;
    }

    const faviconUpload = document.getElementById('admin-favicon-upload-preview');
    const faviconPreview = document.getElementById('admin-favicon-preview');
    const faviconMarkup = `<img src="${url}" alt="${escapeHTML(name)}" class="h-full w-full rounded-md object-cover">`;
    if (faviconUpload) faviconUpload.innerHTML = faviconMarkup;
    if (faviconPreview) faviconPreview.innerHTML = faviconMarkup;
}

function setAdminBrandInitial(name) {
    const initial = escapeHTML(name.charAt(0).toUpperCase() || 'G');
    const sidebarLogo = document.getElementById('admin-logo-preview');
    const uploadPreview = document.getElementById('admin-logo-upload-preview');
    const brandLogo = document.getElementById('admin-brand-logo-box');
    const faviconUpload = document.getElementById('admin-favicon-upload-preview');
    const faviconPreview = document.getElementById('admin-favicon-preview');
    if (sidebarLogo) sidebarLogo.innerHTML = initial;
    if (uploadPreview) uploadPreview.innerHTML = initial;
    if (brandLogo) brandLogo.innerHTML = initial;
    if (faviconUpload && !faviconUpload.querySelector('img')) faviconUpload.innerHTML = initial;
    if (faviconPreview && !faviconPreview.querySelector('img')) faviconPreview.innerHTML = initial;
}

// WebRTC state
let peerConnection = null;
let localStream = null;
let micReady = false;
let pushToTalk = false;
let pttActive = false;

// VAD state
let audioContext = null;
let analyser = null;
let vadInterval = null;
let isSpeaking = false;
let vadThreshold = 25;
let currentVadLevel = 0;

// Screen share state
let screenStream = null;
let screenSender = null;
let isScreenSharing = false;
let screenPreviewInterval = null;
let latestScreenPreview = null;
let screenShareUsername = null;

// Room state
const mockRoomParticipants = {
    room_public: ['علی', 'رضا'],
    room_meeting_1: ['مریم', 'سارا'],
    room_test: ['تک کاربر'],
};

function enterLobbyRoom(roomKey) {
    currentRoom = roomKey;
    const roomName = t(roomKey);

    document.getElementById('lobby').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    document.getElementById('room-entry-banner').classList.remove('hidden');
    document.getElementById('room-state-panel').classList.remove('hidden');
    document.getElementById('meeting-chat-panel').classList.add('hidden');
    document.getElementById('whiteboard-modal').classList.add('hidden');

    document.getElementById('active-room-name').textContent = roomName;
    document.getElementById('sidebar-room-name').textContent = roomName;

    renderRoomParticipants();
    showRoomEvent(t('system_messages.joined_room', { room: roomName }), 'joined');
    resetMeetingChat();
    addMeetingChatMessage('system', t('system_messages.user_joined'));
}

function leaveLobbyRoom() {
    if (!currentRoom) return;

    const roomName = t(currentRoom);
    currentRoom = null;

    document.getElementById('app').classList.add('hidden');
    document.getElementById('lobby').classList.remove('hidden');
    document.getElementById('room-entry-banner').classList.add('hidden');
    document.getElementById('room-state-panel').classList.add('hidden');
    document.getElementById('meeting-chat-panel').classList.add('hidden');
    document.getElementById('whiteboard-modal').classList.add('hidden');
    document.getElementById('active-room-name').textContent = '';
    document.getElementById('sidebar-room-name').textContent = '';

    addMeetingChatMessage('system', t('system_messages.user_left'));
    showRoomEvent(t('system_messages.left_room', { room: roomName }), 'left');
}

function renderRoomParticipants() {
    const container = document.getElementById('room-participants');
    if (!container || !currentRoom) return;

    const participants = [...(mockRoomParticipants[currentRoom] || []), t('me')];
    container.innerHTML = participants.map(name => `
        <div class="flex items-center gap-2 rounded-lg bg-vc-channel/60 px-2 py-1.5 text-right">
            <div class="w-6 h-6 rounded-full bg-vc-accent/20 text-vc-accent flex items-center justify-center text-xs font-bold">
                ${escapeHTML(name.charAt(0))}
            </div>
            <span class="text-sm text-vc-text">${escapeHTML(name)}</span>
        </div>
    `).join('');
}

function showRoomEvent(message, type) {
    const roomEvent = document.getElementById('room-event-message');
    const lobbyEvent = document.getElementById('lobby-room-event');
    const color = type === 'left' ? 'text-vc-yellow' : 'text-vc-green';

    if (roomEvent) {
        roomEvent.className = `mb-3 text-xs ${color}`;
        roomEvent.textContent = message;
    }
    if (lobbyEvent) {
        lobbyEvent.className = `mt-3 text-sm ${color}`;
        lobbyEvent.textContent = message;
    }
}

function toggleMeetingChat() {
    const panel = document.getElementById('meeting-chat-panel');
    if (!panel) return;
    panel.classList.toggle('hidden');
}

function resetMeetingChat() {
    meetingChatMessages = [];
    renderMeetingChat();
}

function handleMeetingChatSubmit(event) {
    event.preventDefault();
    const input = document.getElementById('meeting-chat-input');
    if (!input) return;

    const text = input.value.trim();
    if (!text) return;

    addMeetingChatMessage('normal', text);
    input.value = '';
}

async function handleMeetingFileSelect(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file) return;

    const message = {
        type: 'file',
        name: file.name,
        size: file.size,
        fileType: detectMeetingFileType(file),
        url: URL.createObjectURL(file),
        status: 'uploading',
    };

    meetingChatMessages.push(message);
    renderMeetingChat();
    input.value = '';

    try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('room_key', currentRoom || '');
        formData.append('room_name', currentRoom ? t(currentRoom) : '');

        const response = await fetch('/files/upload', {
            method: 'POST',
            body: formData,
            credentials: 'same-origin',
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'upload failed');

        message.id = data.file?.id;
        message.url = data.file?.download_url || message.url;
        message.status = 'uploaded';
        renderMeetingChat();
    } catch (err) {
        message.status = 'failed';
        renderMeetingChat();
    }
}

function addMeetingChatMessage(type, text) {
    meetingChatMessages.push({ type, text });
    renderMeetingChat();
}

function renderMeetingChat() {
    const list = document.getElementById('meeting-chat-messages');
    if (!list) return;

    list.innerHTML = meetingChatMessages.map(message => {
        if (message.type === 'system') {
            return `
                <div class="text-right text-xs text-vc-muted bg-vc-bg/60 border border-vc-border rounded-lg px-3 py-2">
                    ${escapeHTML(message.text)}
                </div>
            `;
        }

        if (message.type === 'file') {
            return renderMeetingFileMessage(message);
        }

        return `
            <div class="text-right">
                <div class="text-xs text-vc-muted mb-1">${t('me')}</div>
                <div class="inline-block max-w-full rounded-lg bg-vc-accent/20 text-vc-text px-3 py-2 text-sm leading-6">
                    ${escapeHTML(message.text)}
                </div>
            </div>
        `;
    }).join('');

    list.scrollTop = list.scrollHeight;
}

function renderMeetingFileMessage(message) {
    const statusText = {
        uploading: t('upload_uploading'),
        uploaded: t('upload_uploaded'),
        failed: t('upload_failed'),
    }[message.status] || '';
    const statusClass = message.status === 'failed' ? 'text-vc-red' : message.status === 'uploaded' ? 'text-vc-green' : 'text-vc-yellow';

    return `
        <div class="text-right">
            <div class="text-xs text-vc-muted mb-1">${t('me')}</div>
            <div class="rounded-lg bg-vc-channel/80 border border-vc-border px-3 py-2 text-sm">
                <div class="flex items-center justify-between gap-3">
                    <div class="min-w-0">
                        <div class="font-medium text-vc-text truncate">${escapeHTML(message.name)}</div>
                        <div class="text-xs text-vc-muted mt-1">${message.fileType} · ${formatFileSize(message.size)}</div>
                    </div>
                    <a href="${message.status === 'uploaded' ? message.url : '#'}" download="${escapeHTML(message.name)}"
                        class="px-3 py-1.5 rounded-lg bg-vc-bg text-xs ${message.status === 'uploaded' ? 'text-vc-text hover:bg-vc-hover' : 'text-vc-muted pointer-events-none'}">
                        ${t('download')}
                    </a>
                </div>
                <div class="mt-2 text-xs ${statusClass}">${statusText}</div>
            </div>
        </div>
    `;
}

function detectMeetingFileType(file) {
    if (file.type.startsWith('image/')) return t('file_image');
    if (file.type === 'application/pdf') return 'PDF';
    return t('file_general');
}

function formatFileSize(size) {
    if (size < 1024) return `${size} ${t('bytes')}`;
    if (size < 1024 * 1024) return `${Math.round(size / 1024)} ${t('kilobytes')}`;
    return `${(size / (1024 * 1024)).toFixed(1)} ${t('megabytes')}`;
}

function escapeHTML(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function toggleWhiteboard() {
    const modal = document.getElementById('whiteboard-modal');
    if (!modal) return;

    const willOpen = modal.classList.contains('hidden');
    modal.classList.toggle('hidden');

    if (willOpen) {
        requestAnimationFrame(() => {
            initWhiteboard();
            resizeWhiteboardCanvas();
        });
    }
}

function initWhiteboard() {
    if (whiteboardInitialized) return;

    const canvas = document.getElementById('whiteboard-canvas');
    if (!canvas) return;

    canvas.addEventListener('pointerdown', startWhiteboardStroke);
    canvas.addEventListener('pointermove', moveWhiteboardStroke);
    canvas.addEventListener('pointerup', endWhiteboardStroke);
    canvas.addEventListener('pointercancel', endWhiteboardStroke);
    window.addEventListener('resize', resizeWhiteboardCanvas);

    whiteboardInitialized = true;
    setWhiteboardTool('pen');
}

function resizeWhiteboardCanvas() {
    const canvas = document.getElementById('whiteboard-canvas');
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
}

function setWhiteboardTool(tool) {
    whiteboardTool = tool;
    const penBtn = document.getElementById('whiteboard-pen-btn');
    const eraserBtn = document.getElementById('whiteboard-eraser-btn');

    if (penBtn) {
        penBtn.className = `px-3 py-2 rounded-lg text-sm font-medium transition ${tool === 'pen' ? 'bg-vc-accent/20 text-vc-accent' : 'bg-vc-channel hover:bg-vc-hover text-vc-muted'}`;
    }
    if (eraserBtn) {
        eraserBtn.className = `px-3 py-2 rounded-lg text-sm font-medium transition ${tool === 'eraser' ? 'bg-vc-accent/20 text-vc-accent' : 'bg-vc-channel hover:bg-vc-hover text-vc-muted'}`;
    }
}

function startWhiteboardStroke(event) {
    const canvas = document.getElementById('whiteboard-canvas');
    if (!canvas) return;

    whiteboardIsDrawing = true;
    whiteboardCurrentStroke = [getWhiteboardPoint(event, canvas)];
    canvas.setPointerCapture(event.pointerId);
}

function moveWhiteboardStroke(event) {
    if (!whiteboardIsDrawing) return;

    const canvas = document.getElementById('whiteboard-canvas');
    if (!canvas) return;

    const point = getWhiteboardPoint(event, canvas);
    const previous = whiteboardCurrentStroke[whiteboardCurrentStroke.length - 1];
    whiteboardCurrentStroke.push(point);
    drawWhiteboardSegment(previous, point, whiteboardTool);
}

function endWhiteboardStroke() {
    if (!whiteboardIsDrawing) return;

    whiteboardIsDrawing = false;
    if (whiteboardCurrentStroke.length > 1) {
        broadcastWhiteboardMessage({
            type: 'whiteboard_stroke',
            payload: {
                tool: whiteboardTool,
                points: whiteboardCurrentStroke,
            },
        });
    }
    whiteboardCurrentStroke = [];
}

function getWhiteboardPoint(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
    };
}

function drawWhiteboardSegment(from, to, tool) {
    const canvas = document.getElementById('whiteboard-canvas');
    if (!canvas || !from || !to) return;

    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : '#111827';
    ctx.lineWidth = tool === 'eraser' ? 18 : 3;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
}

function applyWhiteboardStroke(stroke) {
    if (!stroke || !Array.isArray(stroke.points)) return;

    for (let i = 1; i < stroke.points.length; i++) {
        drawWhiteboardSegment(stroke.points[i - 1], stroke.points[i], stroke.tool || 'pen');
    }
}

function clearWhiteboard(shouldBroadcast = true) {
    const canvas = document.getElementById('whiteboard-canvas');
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
    setWhiteboardStatus(t('whiteboard_cleared'));

    if (shouldBroadcast) {
        broadcastWhiteboardMessage({ type: 'whiteboard_clear', payload: {} });
    }
}

function saveWhiteboardUI() {
    const canvas = document.getElementById('whiteboard-canvas');
    if (!canvas) return;

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'whiteboard.png';
    link.click();
    setWhiteboardStatus(t('save'));
}

function setWhiteboardStatus(text) {
    const status = document.getElementById('whiteboard-status');
    if (!status) return;

    status.textContent = text;
    window.setTimeout(() => {
        if (status.textContent === text) status.textContent = '';
    }, 2000);
}

function broadcastWhiteboardMessage(message) {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
    }
}

// ─── WebSocket ────────────────────────────────────────────────

function connectWS() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}/ws`);

    ws.onopen = () => {
        reconnectAttempts = 0;
        setConnectionStatus('connected');
    };

    ws.onclose = () => {
        setConnectionStatus('reconnecting');
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
        reconnectAttempts++;
        setTimeout(connectWS, delay);
    };

    ws.onerror = () => {
        ws.close();
    };

    ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        handleWSMessage(msg);
    };
}

function handleWSMessage(msg) {
    switch (msg.type) {
        case 'channel_users':
            updateChannelUsers(msg.channel_id, msg.users || []);
            break;
        case 'presence':
            updatePresence(msg.channels || {});
            break;
        case 'webrtc_answer':
            handleWebRTCAnswer(msg.payload);
            break;
        case 'webrtc_offer':
            handleWebRTCOffer(msg.payload);
            break;
        case 'ice_candidate':
            handleRemoteICECandidate(msg.payload);
            break;
        case 'screen_preview':
            latestScreenPreview = msg.payload.image;
            screenShareUsername = msg.username || null;
            // If there's already a play overlay visible, update its background
            if (document.getElementById('screen-share-play-overlay')) {
                updateScreenPreviewOverlay();
            } else if (!document.getElementById('screen-share-video') || document.getElementById('screen-share-video').classList.contains('hidden')) {
                // No video playing yet — show a preview container so user sees something is shared
                showScreenPreviewPlaceholder();
            }
            break;
        case 'screen_preview_clear':
            latestScreenPreview = null;
            screenShareUsername = null;
            removeRemoteVideo();
            break;
        case 'whiteboard_stroke':
            applyWhiteboardStroke(msg.payload);
            break;
        case 'whiteboard_clear':
            clearWhiteboard(false);
            break;
    }
}

function setConnectionStatus(state) {
    const el = document.getElementById('connection-status');
    const rtcEl = document.getElementById('rtc-status');
    if (state === 'connected') {
        el.textContent = t('system_messages.connected');
        el.className = 'text-xs text-vc-green';
    } else if (state === 'reconnecting') {
        el.textContent = t('system_messages.reconnecting');
        el.className = 'text-xs text-vc-yellow';
    }
    if (rtcEl) updateRTCStatus();
}

function sendWS(msg) {
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
    }
}

// ─── Channel Users UI ─────────────────────────────────────────

function updateChannelUsers(channelID, users) {
    const container = document.getElementById(`ch-users-${channelID}`);
    const countEl = document.getElementById(`ch-count-${channelID}`);
    if (!container) return;

    // Sort for stable order
    users.sort((a, b) => a.Username.localeCompare(b.Username));

    if (countEl) {
        countEl.textContent = users.length > 0 ? t('users_present', { count: users.length }) : '';
    }

    const currentUsernames = new Set(users.map(u => u.Username));
    const existingItems = container.querySelectorAll('[data-sidebar-user]');
    const existingMap = {};
    existingItems.forEach(el => { existingMap[el.dataset.sidebarUser] = el; });

    // Remove users no longer present
    existingItems.forEach(el => {
        if (!currentUsernames.has(el.dataset.sidebarUser)) el.remove();
    });

    // Add or update each user
    users.forEach(u => {
        const existing = existingMap[u.Username];
        if (existing) {
            // Update in place
            const avatar = existing.querySelector('.sb-avatar');
            if (avatar) avatar.className = `sb-avatar w-6 h-6 rounded-full ${u.Speaking ? 'bg-vc-accent speaking-ring' : 'bg-vc-channel'} flex items-center justify-center text-xs font-bold text-white`;
            const name = existing.querySelector('.sb-name');
            if (name) name.className = `sb-name ${u.Muted ? 'text-vc-muted line-through' : 'text-vc-text'}`;
            const muteIcon = existing.querySelector('.sb-mute');
            if (muteIcon) muteIcon.style.display = u.Muted ? '' : 'none';
            const speakingEl = existing.querySelector('.sb-speaking');
            if (speakingEl) speakingEl.style.display = u.Speaking ? '' : 'none';
        } else {
            const div = document.createElement('div');
            div.dataset.sidebarUser = u.Username;
            div.className = 'flex items-center gap-2 px-2 py-1 rounded text-sm text-right fade-in';
            div.innerHTML = `
                <div class="relative">
                    <div class="sb-avatar w-6 h-6 rounded-full ${u.Speaking ? 'bg-vc-accent speaking-ring' : 'bg-vc-channel'} flex items-center justify-center text-xs font-bold text-white">
                        ${u.Username.charAt(0).toUpperCase()}
                    </div>
                </div>
                <span class="sb-name ${u.Muted ? 'text-vc-muted line-through' : 'text-vc-text'}">${u.Username}</span>
                <svg class="sb-mute w-3 h-3 text-vc-red mr-auto" fill="currentColor" viewBox="0 0 24 24" style="display:${u.Muted ? '' : 'none'}"><path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/></svg>
                <div class="sb-speaking mr-auto flex gap-0.5" style="display:${u.Speaking ? '' : 'none'}"><div class="w-1 h-3 bg-vc-accent rounded-full animate-pulse"></div><div class="w-1 h-4 bg-vc-accent rounded-full animate-pulse" style="animation-delay:0.1s"></div><div class="w-1 h-2 bg-vc-accent rounded-full animate-pulse" style="animation-delay:0.2s"></div></div>
            `;
            container.appendChild(div);
        }
    });

    if (channelID === currentChannelID) {
        updateMainContent(channelID, users);
    }
}

function updatePresence(channels) {
    for (const [chID, users] of Object.entries(channels)) {
        updateChannelUsers(parseInt(chID), users || []);
    }
}

// ─── Channel Join/Leave ───────────────────────────────────────

function joinChannel(channelID, channelName) {
    if (currentChannelID === channelID) return;

    document.querySelectorAll('.channel-item').forEach(el => {
        el.classList.remove('bg-vc-hover/50');
    });
    const item = document.querySelector(`[data-channel-id="${channelID}"]`);
    if (item) item.classList.add('bg-vc-hover/50');

    // Cleanup previous WebRTC
    cleanupWebRTC();

    currentChannelID = channelID;
    sendWS({ type: 'join_channel', payload: { channel_id: channelID } });

    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = `
        <div class="w-full h-full flex flex-col text-right">
            <div class="px-6 py-4 border-b border-vc-border flex items-center gap-3">
                <svg class="w-6 h-6 text-vc-accent" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/>
                </svg>
                <h2 class="text-xl font-bold">${channelName}</h2>
                <div id="rtc-status" class="flex items-center gap-1.5 mr-4">
                    <div class="w-2 h-2 rounded-full bg-vc-yellow animate-pulse"></div>
                    <span class="text-xs text-vc-yellow">${t('system_messages.connecting')}</span>
                </div>
                <button onclick="leaveChannel()" class="mr-auto px-4 py-1.5 bg-vc-red/20 hover:bg-vc-red/30 text-vc-red text-sm font-medium rounded-lg transition">
                    ${t('leave_channel')}
                </button>
            </div>
            <div class="flex-1 flex flex-col overflow-y-auto p-8">
                <div id="screen-share-anchor"></div>
                <div class="flex-1 flex items-center justify-center" id="channel-view-users">
                    <div class="text-center text-vc-muted">
                        <p>${t('joining_channel')}</p>
                    </div>
                </div>
            </div>
            <div class="px-6 py-3 border-t border-vc-border bg-vc-sidebar/50 flex items-center justify-center gap-4">
                <button onclick="toggleMute()" id="main-mute-btn"
                    class="flex items-center gap-2 px-4 py-2 rounded-lg ${isMuted ? 'bg-vc-red/20 text-vc-red' : 'bg-vc-channel hover:bg-vc-hover text-vc-text'} transition">
                    <svg class="w-5 h-5" id="main-icon-mic" fill="currentColor" viewBox="0 0 24 24">
                        ${isMuted ?
                            '<path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>' :
                            '<path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>'}
                    </svg>
                    <span id="main-mute-text">${isMuted ? t('mic_on') : t('mic_off')}</span>
                </button>
                <button onclick="toggleCamera()" id="camera-btn"
                    class="flex items-center gap-2 px-4 py-2 rounded-lg ${isCameraEnabled ? 'bg-vc-green/20 text-vc-green' : 'bg-vc-channel hover:bg-vc-hover text-vc-text'} transition">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M4 6h8a3 3 0 013 3v6a3 3 0 01-3 3H4a1 1 0 01-1-1V7a1 1 0 011-1z"/>
                    </svg>
                    <span id="camera-btn-text">${t('camera')}</span>
                </button>
                <button onclick="isScreenSharing ? stopScreenShare() : startScreenShare()" id="screen-share-btn"
                    class="flex items-center gap-2 px-4 py-2 rounded-lg bg-vc-channel hover:bg-vc-hover text-vc-text transition">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                    </svg>
                    <span>${t('screen_share')}</span>
                </button>
                <button onclick="toggleWhiteboard()" id="whiteboard-btn"
                    class="flex items-center gap-2 px-4 py-2 rounded-lg bg-vc-channel hover:bg-vc-hover text-vc-text transition">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5h16v10H4zM8 19h8M12 15v4"/>
                    </svg>
                    <span>${t('whiteboard')}</span>
                </button>
                <div class="flex items-center gap-2">
                    <span class="text-xs text-vc-muted">${t('sensitivity')}</span>
                    <div class="flex items-center gap-2 w-36">
                        <input type="range" min="1" max="60" value="${vadThreshold}" oninput="setVadThreshold(this.value)"
                            class="w-full h-1.5 rounded-full appearance-none bg-vc-border cursor-pointer accent-vc-accent">
                    </div>
                    <div class="w-16 h-2 bg-vc-bg rounded-full overflow-hidden border border-vc-border">
                        <div id="vad-meter" class="h-full rounded-full bg-vc-muted/50 transition-all duration-75" style="width:0%"></div>
                    </div>
                </div>
                <button onclick="togglePTT()" id="ptt-btn"
                    class="flex items-center gap-2 px-4 py-2 rounded-lg ${pushToTalk ? 'bg-vc-accent/20 text-vc-accent' : 'bg-vc-channel hover:bg-vc-hover text-vc-muted'} transition text-sm">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                    </svg>
                    ${t('ptt', { state: pushToTalk ? t('enabled') : t('disabled') })}
                </button>
                <div class="text-xs text-vc-muted" id="ptt-hint">${pushToTalk ? t('ptt_hint') : ''}</div>
            </div>
        </div>
    `;

    // Start WebRTC
    startWebRTC();
}

function updateMainContent(channelID, users) {
    const container = document.getElementById('channel-view-users');
    if (!container) return;

    // Sort users consistently by username to prevent reordering
    users.sort((a, b) => a.Username.localeCompare(b.Username));

    if (users.length === 0) {
        container.innerHTML = `
            <div class="text-center text-vc-muted">
                <p class="text-lg font-medium">${t('empty_states.no_users')}</p>
                <p class="text-sm mt-1">${t('empty_states.invite_users')}</p>
            </div>
        `;
        return;
    }

    // Check if grid already exists — if so, update in place
    let grid = container.querySelector('.user-grid');
    if (!grid) {
        grid = document.createElement('div');
        grid.className = 'user-grid grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6';
        container.innerHTML = '';
        container.appendChild(grid);
    }

    const existingCards = grid.querySelectorAll('[data-username]');
    const existingMap = {};
    existingCards.forEach(card => { existingMap[card.dataset.username] = card; });

    const currentUsernames = new Set(users.map(u => u.Username));

    // Remove users no longer present
    existingCards.forEach(card => {
        if (!currentUsernames.has(card.dataset.username)) {
            card.remove();
        }
    });

    // Add or update each user
    users.forEach(u => {
        const existing = existingMap[u.Username];
        if (existing) {
            // Update in place — only change classes/content that differ
            const border = u.Speaking ? 'border-vc-green shadow-lg shadow-vc-green/20' : 'border-vc-border';
            existing.className = `flex flex-col items-center gap-3 p-4 rounded-xl bg-vc-sidebar/50 border ${border} transition-all duration-200`;

            const avatar = existing.querySelector('.avatar-circle');
            if (avatar) {
                avatar.className = `avatar-circle w-16 h-16 rounded-full ${u.Speaking ? 'bg-vc-accent speaking-ring' : 'bg-vc-channel'} flex items-center justify-center text-2xl font-bold text-white transition-all`;
            }

            const muteIndicator = existing.querySelector('.mute-indicator');
            if (muteIndicator) muteIndicator.style.display = u.Muted ? '' : 'none';

            const nameEl = existing.querySelector('.user-name');
            if (nameEl) nameEl.className = `user-name text-sm font-medium ${u.Muted ? 'text-vc-muted' : 'text-vc-text'}`;

            const speakingIndicator = existing.querySelector('.speaking-indicator');
            if (speakingIndicator) speakingIndicator.style.display = u.Speaking ? '' : 'none';
            const spacer = existing.querySelector('.speaking-spacer');
            if (spacer) spacer.style.display = u.Speaking ? 'none' : '';
        } else {
            // New user — create card with fade-in
            const card = document.createElement('div');
            card.dataset.username = u.Username;
            card.className = `flex flex-col items-center gap-3 p-4 rounded-xl bg-vc-sidebar/50 border ${u.Speaking ? 'border-vc-green shadow-lg shadow-vc-green/20' : 'border-vc-border'} fade-in transition-all duration-200`;
            card.innerHTML = `
                <div class="relative">
                    <div class="avatar-circle w-16 h-16 rounded-full ${u.Speaking ? 'bg-vc-accent speaking-ring' : 'bg-vc-channel'} flex items-center justify-center text-2xl font-bold text-white transition-all">
                        ${u.Username.charAt(0).toUpperCase()}
                    </div>
                    <div class="mute-indicator absolute -bottom-1 -left-1 w-6 h-6 rounded-full bg-vc-red flex items-center justify-center" style="display:${u.Muted ? '' : 'none'}"><svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/></svg></div>
                </div>
                <span class="user-name text-sm font-medium ${u.Muted ? 'text-vc-muted' : 'text-vc-text'}">${u.Username}</span>
                <div class="speaking-indicator flex gap-1" style="display:${u.Speaking ? '' : 'none'}"><div class="w-1.5 h-3 bg-vc-accent rounded-full animate-pulse"></div><div class="w-1.5 h-5 bg-vc-accent rounded-full animate-pulse" style="animation-delay:0.15s"></div><div class="w-1.5 h-3 bg-vc-accent rounded-full animate-pulse" style="animation-delay:0.3s"></div></div>
                <div class="speaking-spacer h-5" style="display:${u.Speaking ? 'none' : ''}"></div>
            `;
            grid.appendChild(card);
        }
    });
}

function leaveChannel() {
    if (!currentChannelID) return;
    sendWS({ type: 'leave_channel' });
    currentChannelID = null;
    cleanupWebRTC();

    document.querySelectorAll('.channel-item').forEach(el => {
        el.classList.remove('bg-vc-hover/50');
    });

    document.getElementById('main-content').innerHTML = `
        <div class="text-center text-vc-muted">
            <svg class="w-20 h-20 mx-auto mb-4 opacity-20" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
            </svg>
            <p class="text-lg font-medium">${t('empty_states.select_voice_channel')}</p>
            <p class="text-sm mt-1">${t('empty_states.select_voice_channel_hint')}</p>
        </div>
    `;
}

// ─── Mute / PTT ───────────────────────────────────────────────

function toggleMute() {
    // Can't unmute without mic access
    if (!localStream && isMuted) return;

    isMuted = !isMuted;
    sendWS({ type: 'mute', payload: { muted: isMuted } });

    // Mute/unmute the actual audio track
    if (localStream) {
        localStream.getAudioTracks().forEach(t => {
            t.enabled = !isMuted;
        });
    }

    updateMuteUI();
}

async function toggleCamera() {
    if (isCameraEnabled) {
        stopCamera();
        return;
    }

    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
        });
        isCameraEnabled = true;

        const track = cameraStream.getVideoTracks()[0];
        if (track && peerConnection) {
            cameraSender = peerConnection.addTrack(track, cameraStream);
        }

        showLocalCameraPreview(cameraStream);
        updateCameraUI();
    } catch (err) {
        console.error('Camera setup failed:', err);
        showCameraStatus(t('camera_denied'), 'error');
    }
}

function stopCamera() {
    if (cameraSender && peerConnection) {
        try {
            peerConnection.removeTrack(cameraSender);
        } catch (err) {
            console.error('Failed to remove camera track:', err);
        }
    }
    cameraSender = null;

    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    isCameraEnabled = false;
    removeLocalCameraPreview();
    updateCameraUI();
}

function showLocalCameraPreview(stream) {
    removeLocalCameraPreview();

    const container = document.getElementById('channel-view-users');
    if (!container) return;

    const preview = document.createElement('div');
    preview.id = 'local-camera-preview';
    preview.dir = 'rtl';
    preview.className = 'w-full mb-4 grid grid-cols-1 md:grid-cols-2 gap-4';
    preview.innerHTML = `
        <div class="bg-black rounded-xl overflow-hidden relative min-h-48">
            <video class="w-full h-full object-cover" autoplay muted playsinline></video>
            <div class="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">${t('your_camera')}</div>
        </div>
        <div class="rounded-xl border border-dashed border-vc-border bg-vc-sidebar/50 flex items-center justify-center text-center p-6">
            <div>
                <div class="text-sm text-vc-text font-medium">${t('remote_video')}</div>
                <div class="text-xs text-vc-muted mt-1">${t('remote_video_hint')}</div>
            </div>
        </div>
    `;

    const video = preview.querySelector('video');
    video.srcObject = stream;
    container.parentElement.insertBefore(preview, container);
    video.play().catch(() => {});
}

function removeLocalCameraPreview() {
    const preview = document.getElementById('local-camera-preview');
    if (preview) preview.remove();
}

function updateCameraUI() {
    const btn = document.getElementById('camera-btn');
    const text = document.getElementById('camera-btn-text');
    if (btn) {
        btn.className = `flex items-center gap-2 px-4 py-2 rounded-lg ${isCameraEnabled ? 'bg-vc-green/20 text-vc-green' : 'bg-vc-channel hover:bg-vc-hover text-vc-text'} transition`;
    }
    if (text) text.textContent = isCameraEnabled ? t('camera_off') : t('camera');
}

function showCameraStatus(message, type) {
    const container = document.getElementById('channel-view-users');
    if (!container) return;

    const status = document.createElement('div');
    status.className = `mb-4 text-sm text-center ${type === 'error' ? 'text-vc-red' : 'text-vc-muted'}`;
    status.textContent = message;
    container.parentElement.insertBefore(status, container);
    window.setTimeout(() => status.remove(), 2500);
}

function togglePTT() {
    pushToTalk = !pushToTalk;
    const btn = document.getElementById('ptt-btn');
    const hint = document.getElementById('ptt-hint');
    if (btn) {
        btn.className = `flex items-center gap-2 px-4 py-2 rounded-lg ${pushToTalk ? 'bg-vc-accent/20 text-vc-accent' : 'bg-vc-channel hover:bg-vc-hover text-vc-muted'} transition text-sm`;
        btn.innerHTML = `
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
            </svg>
            ${t('ptt', { state: pushToTalk ? t('enabled') : t('disabled') })}`;
    }
    if (hint) hint.textContent = pushToTalk ? t('ptt_hint') : '';

    if (pushToTalk) {
        // In PTT mode, mute by default
        if (localStream) {
            localStream.getAudioTracks().forEach(t => { t.enabled = false; });
        }
    } else {
        // Open mic mode - respect mute state
        if (localStream) {
            localStream.getAudioTracks().forEach(t => { t.enabled = !isMuted; });
        }
    }
}

// ─── WebRTC ───────────────────────────────────────────────────

async function startWebRTC() {
    try {
        // Get microphone access
        localStream = await navigator.mediaDevices.getUserMedia({
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
            },
            video: false,
        });

        // Apply mute state
        localStream.getAudioTracks().forEach(t => {
            t.enabled = pushToTalk ? false : !isMuted;
        });

        // Setup VAD
        setupVAD(localStream);

        // Create peer connection
        peerConnection = new RTCPeerConnection({
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' },
            ],
        });

        // Add audio track
        localStream.getTracks().forEach(track => {
            peerConnection.addTrack(track, localStream);
        });
        if (cameraStream) {
            cameraStream.getVideoTracks().forEach(track => {
                cameraSender = peerConnection.addTrack(track, cameraStream);
            });
        }

        // Handle remote tracks (audio from other peers)
        peerConnection.ontrack = (event) => {
            if (event.track.kind === 'audio') {
                const audio = new Audio();
                audio.srcObject = event.streams[0];
                audio.autoplay = true;
                audio.play().catch(() => {});
            } else if (event.track.kind === 'video') {
                const stream = event.streams[0] || new MediaStream([event.track]);
                showRemoteVideo(stream, event.track);
            }
        };

        // ICE candidates
        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                sendWS({
                    type: 'ice_candidate',
                    payload: { candidate: event.candidate.toJSON() },
                });
            }
        };

        // Connection state
        peerConnection.onconnectionstatechange = () => {
            updateRTCStatus();
        };

        peerConnection.oniceconnectionstatechange = () => {
            updateRTCStatus();
        };

        // Create and send offer
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);

        sendWS({
            type: 'webrtc_offer',
            payload: { sdp: offer.sdp },
        });

    } catch (err) {
        console.error('WebRTC setup failed:', err);
        updateRTCStatusText('error', t('system_messages.mic_denied'));
        showGlobalMicWarning();
        // Force muted state when mic is unavailable
        if (!isMuted) {
            isMuted = true;
            sendWS({ type: 'mute', payload: { muted: true } });
            updateMuteUI();
        }
    }
}

function updateMuteUI() {
    // Update sidebar icons
    const sidebarMic = document.getElementById('icon-mic');
    const sidebarMicOff = document.getElementById('icon-mic-off');
    if (sidebarMic) sidebarMic.classList.toggle('hidden', isMuted);
    if (sidebarMicOff) sidebarMicOff.classList.toggle('hidden', !isMuted);

    // Update main content button
    const mainBtn = document.getElementById('main-mute-btn');
    const mainText = document.getElementById('main-mute-text');
    const mainIcon = document.getElementById('main-icon-mic');
    if (mainBtn) {
        mainBtn.className = `flex items-center gap-2 px-4 py-2 rounded-lg ${isMuted ? 'bg-vc-red/20 text-vc-red' : 'bg-vc-channel hover:bg-vc-hover text-vc-text'} transition`;
    }
    if (mainText) mainText.textContent = isMuted ? t('mic_on') : t('mic_off');
    if (mainIcon) {
        mainIcon.innerHTML = isMuted ?
            '<path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>' :
            '<path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>';
    }
}

function handleWebRTCAnswer(payload) {
    if (!peerConnection) return;
    peerConnection.setRemoteDescription(
        new RTCSessionDescription({ type: 'answer', sdp: payload.sdp })
    ).catch(err => console.error('Failed to set remote description:', err));
}

async function handleWebRTCOffer(payload) {
    // Server-initiated renegotiation (new peer joined with audio)
    if (!peerConnection) return;

    await peerConnection.setRemoteDescription(
        new RTCSessionDescription({ type: 'offer', sdp: payload.sdp })
    );

    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    sendWS({
        type: 'webrtc_answer',
        payload: { sdp: answer.sdp },
    });

    // Check if remote video tracks are still present; if not, remove video container
    const receivers = peerConnection.getReceivers();
    const hasVideo = receivers.some(r => r.track && r.track.kind === 'video' && r.track.readyState === 'live');
    if (!hasVideo) {
        removeRemoteVideo();
    }
}

function handleRemoteICECandidate(payload) {
    if (!peerConnection) return;
    peerConnection.addIceCandidate(new RTCIceCandidate(payload.candidate))
        .catch(err => console.error('Failed to add ICE candidate:', err));
}

async function startScreenShare() {
    if (!peerConnection || isScreenSharing) return;

    try {
        screenStream = await navigator.mediaDevices.getDisplayMedia({
            video: { cursor: 'always' },
            audio: false,
        });

        const videoTrack = screenStream.getVideoTracks()[0];
        screenSender = peerConnection.addTrack(videoTrack, screenStream);
        isScreenSharing = true;

        // When user stops sharing via browser UI
        videoTrack.onended = () => {
            stopScreenShare();
        };

        // Show local preview
        showLocalScreenPreview(screenStream);

        // Renegotiate
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        sendWS({
            type: 'webrtc_offer',
            payload: { sdp: offer.sdp },
        });

        updateScreenShareUI();

        // Start sending screen preview thumbnails
        setTimeout(captureAndSendPreview, 500);
        screenPreviewInterval = setInterval(captureAndSendPreview, 5 * 60 * 1000);
    } catch (err) {
        console.error('Screen share failed:', err);
    }
}

async function stopScreenShare() {
    if (!isScreenSharing) return;

    clearInterval(screenPreviewInterval);
    screenPreviewInterval = null;

    if (screenSender && peerConnection) {
        peerConnection.removeTrack(screenSender);
    }
    if (screenStream) {
        screenStream.getTracks().forEach(t => t.stop());
        screenStream = null;
    }
    if (cameraStream) {
        cameraStream.getTracks().forEach(t => t.stop());
        cameraStream = null;
    }
    cameraSender = null;
    isCameraEnabled = false;
    removeLocalCameraPreview();
    screenSender = null;
    isScreenSharing = false;

    // Renegotiate to remove video track
    if (peerConnection) {
        try {
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);
            sendWS({
                type: 'webrtc_offer',
                payload: { sdp: offer.sdp },
            });
        } catch (err) {
            console.error('Failed to renegotiate after stopping screen share:', err);
        }
    }

    removeLocalScreenPreview();
    updateScreenShareUI();
}

function showLocalScreenPreview(stream) {
    removeLocalScreenPreview();

    const container = document.getElementById('channel-view-users');
    if (!container) return;

    const previewContainer = document.createElement('div');
    previewContainer.id = 'local-screen-preview';
    previewContainer.dir = 'rtl';
    previewContainer.className = 'w-full bg-black rounded-xl overflow-hidden mb-4 relative';
    previewContainer.style.maxHeight = '70vh';

    const label = document.createElement('div');
    label.className = 'absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded';
    label.textContent = t('your_screen');

    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    video.className = 'w-full h-full object-contain';
    video.style.maxHeight = '70vh';

    previewContainer.appendChild(video);
    previewContainer.appendChild(label);
    container.parentElement.insertBefore(previewContainer, container);
    video.play().catch(() => {});
}

function removeLocalScreenPreview() {
    const el = document.getElementById('local-screen-preview');
    if (el) el.remove();
}

function showRemoteVideo(stream, track) {
    // Remove any existing video container first
    removeRemoteVideo();

    const container = document.getElementById('channel-view-users');
    if (!container) return;

    const videoContainer = document.createElement('div');
    videoContainer.id = 'screen-share-container';
    videoContainer.dir = 'rtl';
    videoContainer.className = 'w-full bg-vc-sidebar rounded-xl overflow-hidden mb-4 relative';
    videoContainer.style.maxHeight = '70vh';

    const video = document.createElement('video');
    video.id = 'screen-share-video';
    video.srcObject = stream;
    video.playsInline = true;
    video.muted = true;
    video.className = 'w-full h-full object-contain hidden';
    video.style.maxHeight = '70vh';

    // Play button overlay
    const playOverlay = document.createElement('div');
    playOverlay.id = 'screen-share-play-overlay';
    playOverlay.dir = 'rtl';
    if (latestScreenPreview) {
        playOverlay.className = 'relative overflow-hidden cursor-pointer';
        playOverlay.style.minHeight = '300px';
        playOverlay.innerHTML = `
            <div class="preview-bg absolute inset-0" style="background-image:url(${latestScreenPreview});background-size:cover;background-position:center;filter:blur(8px);transform:scale(1.1)"></div>
            <div class="relative flex flex-col items-center justify-center gap-3 py-12 z-10">
                <div class="w-16 h-16 rounded-full bg-vc-accent flex items-center justify-center hover:bg-vc-accent/80 transition">
                    <svg class="w-8 h-8 text-white mr-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z"/>
                    </svg>
                </div>
                <span class="text-vc-text text-sm font-medium">${screenShareUsername ? t('sharing_screen_named', { user: screenShareUsername }) : t('sharing_screen_unknown')}</span>
                <span class="text-vc-muted text-xs">${t('click_to_view')}</span>
            </div>
        `;
    } else {
        playOverlay.className = 'flex flex-col items-center justify-center gap-3 py-12 cursor-pointer';
        playOverlay.innerHTML = `
            <div class="w-16 h-16 rounded-full bg-vc-accent flex items-center justify-center hover:bg-vc-accent/80 transition">
                <svg class="w-8 h-8 text-white mr-1" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                </svg>
            </div>
            <span class="text-vc-text text-sm font-medium">${screenShareUsername ? t('sharing_screen_named', { user: screenShareUsername }) : t('sharing_screen_unknown')}</span>
            <span class="text-vc-muted text-xs">${t('click_to_view')}</span>
        `;
    }
    playOverlay.onclick = () => {
        video.classList.remove('hidden');
        playOverlay.remove();
        videoContainer.className = 'w-full bg-black rounded-xl overflow-hidden mb-4 relative';
        video.play().catch(() => {});
    };

    videoContainer.appendChild(video);
    videoContainer.appendChild(playOverlay);
    container.parentElement.insertBefore(videoContainer, container);

    // Clean up when track ends or is muted (SFU removed it)
    track.onended = () => removeRemoteVideo();
    track.onmute = () => removeRemoteVideo();
}

function removeRemoteVideo() {
    const container = document.getElementById('screen-share-container');
    if (container) container.remove();
}

function updateScreenShareUI() {
    const btn = document.getElementById('screen-share-btn');
    if (!btn) return;
    if (isScreenSharing) {
        btn.className = 'flex items-center gap-2 px-4 py-2 rounded-lg bg-vc-green/20 text-vc-green transition';
        btn.innerHTML = `
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
            </svg>
            <span>${t('stop_sharing')}</span>`;
    } else {
        btn.className = 'flex items-center gap-2 px-4 py-2 rounded-lg bg-vc-channel hover:bg-vc-hover text-vc-text transition';
        btn.innerHTML = `
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
            </svg>
            <span>${t('screen_share')}</span>`;
    }
}

function showScreenPreviewPlaceholder() {
    if (!latestScreenPreview) return;
    if (document.getElementById('screen-share-container')) return;

    const container = document.getElementById('channel-view-users');
    if (!container) return;

    const videoContainer = document.createElement('div');
    videoContainer.id = 'screen-share-container';
    videoContainer.dir = 'rtl';
    videoContainer.className = 'w-full bg-vc-sidebar rounded-xl overflow-hidden mb-4 relative';
    videoContainer.style.maxHeight = '70vh';

    const playOverlay = document.createElement('div');
    playOverlay.id = 'screen-share-play-overlay';
    playOverlay.dir = 'rtl';
    playOverlay.className = 'relative overflow-hidden cursor-pointer';
    playOverlay.style.minHeight = '300px';
    playOverlay.innerHTML = `
        <div class="preview-bg absolute inset-0" style="background-image:url(${latestScreenPreview});background-size:cover;background-position:center;filter:blur(8px);transform:scale(1.1)"></div>
        <div class="relative flex flex-col items-center justify-center gap-3 py-12 z-10">
            <div class="w-16 h-16 rounded-full bg-vc-accent flex items-center justify-center hover:bg-vc-accent/80 transition">
                <svg class="w-8 h-8 text-white mr-1" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"/>
                </svg>
            </div>
            <span class="text-vc-text text-sm font-medium">${screenShareUsername ? t('sharing_screen_named', { user: screenShareUsername }) : t('sharing_screen_unknown')}</span>
            <span class="text-vc-muted text-xs">${t('click_to_view')}</span>
        </div>
    `;
    playOverlay.onclick = () => {
        // When clicked, the actual WebRTC video should be available
        // Request a renegotiation or just wait for the video track
        playOverlay.innerHTML = `
            <div class="flex flex-col items-center justify-center gap-3 py-12">
                <div class="w-8 h-8 border-2 border-vc-accent border-t-transparent rounded-full animate-spin"></div>
                <span class="text-vc-muted text-xs">${t('connecting_screen_share')}</span>
            </div>
        `;
    };

    videoContainer.appendChild(playOverlay);
    container.parentElement.insertBefore(videoContainer, container);
}

function captureAndSendPreview() {
    if (!screenStream) return;
    const video = document.querySelector('#local-screen-preview video');
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = Math.round(320 * video.videoHeight / video.videoWidth);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.5);
    sendWS({ type: 'screen_preview', payload: { image: dataUrl } });
}

function updateScreenPreviewOverlay() {
    const overlay = document.getElementById('screen-share-play-overlay');
    if (!overlay || !latestScreenPreview) return;
    // Ensure the overlay has the blurred background structure
    let bgDiv = overlay.querySelector('.preview-bg');
    if (!bgDiv) {
        // Restructure: wrap existing content, add blurred bg
        overlay.className = 'relative overflow-hidden cursor-pointer';
        overlay.style.minHeight = '300px';
        const existingContent = overlay.innerHTML;
        overlay.innerHTML = '';
        bgDiv = document.createElement('div');
        bgDiv.className = 'preview-bg absolute inset-0';
        bgDiv.style.cssText = 'background-size:cover;background-position:center;filter:blur(8px);transform:scale(1.1)';
        overlay.appendChild(bgDiv);
        const contentDiv = document.createElement('div');
        contentDiv.className = 'relative flex flex-col items-center justify-center gap-3 py-12 z-10';
        contentDiv.innerHTML = existingContent;
        overlay.appendChild(contentDiv);
    }
    bgDiv.style.backgroundImage = `url(${latestScreenPreview})`;
}

function cleanupWebRTC() {
    clearInterval(screenPreviewInterval);
    screenPreviewInterval = null;
    latestScreenPreview = null;
    screenShareUsername = null;
    if (vadInterval) {
        clearInterval(vadInterval);
        vadInterval = null;
    }
    if (audioContext) {
        audioContext.close().catch(() => {});
        audioContext = null;
        analyser = null;
    }
    if (screenStream) {
        screenStream.getTracks().forEach(t => t.stop());
        screenStream = null;
    }
    screenSender = null;
    isScreenSharing = false;
    removeRemoteVideo();
    removeLocalScreenPreview();
    if (peerConnection) {
        peerConnection.close();
        peerConnection = null;
    }
    if (localStream) {
        localStream.getTracks().forEach(t => t.stop());
        localStream = null;
    }
    isSpeaking = false;
}

function updateRTCStatus() {
    if (!peerConnection) return;
    const state = peerConnection.connectionState || peerConnection.iceConnectionState;
    switch (state) {
        case 'connected':
        case 'completed':
            updateRTCStatusText('connected', t('system_messages.voice_connected'));
            break;
        case 'connecting':
        case 'checking':
        case 'new':
            updateRTCStatusText('connecting', t('system_messages.connecting'));
            break;
        case 'disconnected':
            updateRTCStatusText('warning', t('system_messages.voice_disconnected'));
            break;
        case 'failed':
            updateRTCStatusText('error', t('system_messages.connection_failed'));
            break;
        case 'closed':
            updateRTCStatusText('error', t('system_messages.connection_closed'));
            break;
    }
}

function updateRTCStatusText(state, text) {
    const el = document.getElementById('rtc-status');
    if (!el) return;

    const colors = {
        connected: { dot: 'bg-vc-green', text: 'text-vc-green', pulse: '' },
        connecting: { dot: 'bg-vc-yellow', text: 'text-vc-yellow', pulse: 'animate-pulse' },
        warning: { dot: 'bg-vc-yellow', text: 'text-vc-yellow', pulse: '' },
        error: { dot: 'bg-vc-red', text: 'text-vc-red', pulse: '' },
    };
    const c = colors[state] || colors.error;
    el.innerHTML = `
        <div class="w-2 h-2 rounded-full ${c.dot} ${c.pulse}"></div>
        <span class="text-xs ${c.text}">${text}</span>
    `;
}

// ─── Voice Activity Detection ─────────────────────────────────

function setupVAD(stream) {
    audioContext = new AudioContext();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.3;

    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let silenceCount = 0;
    const SILENCE_DELAY = 5; // ~250ms at 50ms intervals

    vadInterval = setInterval(() => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
        }
        currentVadLevel = sum / dataArray.length;

        // Update level meter
        const meter = document.getElementById('vad-meter');
        if (meter) {
            const pct = Math.min(100, (currentVadLevel / 80) * 100);
            meter.style.width = pct + '%';
            meter.className = `h-full rounded-full transition-all duration-75 ${currentVadLevel > vadThreshold ? 'bg-vc-green' : 'bg-vc-muted/50'}`;
        }

        if (isMuted || (pushToTalk && !pttActive)) return;

        const voiceDetected = currentVadLevel > vadThreshold;

        if (voiceDetected) {
            silenceCount = 0;
            // Enable audio track when voice detected
            if (localStream) {
                localStream.getAudioTracks().forEach(t => { t.enabled = true; });
            }
            if (!isSpeaking) {
                isSpeaking = true;
                sendWS({ type: 'speaking', payload: { speaking: true } });
            }
        } else {
            silenceCount++;
            if (silenceCount >= SILENCE_DELAY) {
                // Disable audio track when silent
                if (localStream && !pushToTalk) {
                    localStream.getAudioTracks().forEach(t => { t.enabled = false; });
                }
                if (isSpeaking) {
                    isSpeaking = false;
                    sendWS({ type: 'speaking', payload: { speaking: false } });
                }
            }
        }
    }, 50);
}

function setVadThreshold(value) {
    vadThreshold = parseInt(value);
    const label = document.getElementById('vad-threshold-label');
    if (label) label.textContent = vadThreshold;
}

// ─── Push-to-Talk Keyboard ────────────────────────────────────

document.addEventListener('keydown', (e) => {
    if (!pushToTalk || !localStream) return;
    if (e.code === 'Space' && !e.repeat && !isInputFocused()) {
        e.preventDefault();
        pttActive = true;
        localStream.getAudioTracks().forEach(t => { t.enabled = true; });
    }
});

document.addEventListener('keyup', (e) => {
    if (!pushToTalk || !localStream) return;
    if (e.code === 'Space' && !isInputFocused()) {
        e.preventDefault();
        pttActive = false;
        localStream.getAudioTracks().forEach(t => { t.enabled = false; });
    }
});

function isInputFocused() {
    const el = document.activeElement;
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.contentEditable === 'true');
}

// ─── Init ─────────────────────────────────────────────────────

initGlobalShellControls();
initHomePlanControls();
loadLang(currentLang);
initAdminUserControls();
initAdminRoomControls();
initAdminModerationControls();
initAdminBrandingControls();
if (document.getElementById('app') || document.getElementById('lobby')) {
    connectWS();
    checkMicPermission();
}

async function checkMicPermission() {
    try {
        const result = await navigator.permissions.query({ name: 'microphone' });
        if (result.state === 'denied') {
            showGlobalMicWarning();
        } else if (result.state === 'prompt') {
            // Proactively request mic access so the browser shows the permission prompt
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                stream.getTracks().forEach(t => t.stop());
            } catch (e) {
                showGlobalMicWarning();
            }
        }
        result.addEventListener('change', () => {
            if (result.state === 'denied') {
                showGlobalMicWarning();
            } else {
                hideGlobalMicWarning();
            }
        });
    } catch (e) {
        // permissions.query not supported, try getUserMedia directly
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(t => t.stop());
        } catch (err) {
            showGlobalMicWarning();
        }
    }
}

function showGlobalMicWarning() {
    if (!isMuted) {
        isMuted = true;
        updateMuteUI();
    }
    if (document.getElementById('global-mic-warning')) return;
    const banner = document.createElement('div');
    banner.id = 'global-mic-warning';
    banner.dir = 'rtl';
    banner.className = 'fixed top-0 inset-x-0 z-50 bg-vc-red/90 backdrop-blur-sm text-white px-4 py-3 flex items-center justify-center gap-3 text-sm shadow-lg';
    banner.innerHTML = `
        <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
            <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>
        </svg>
        <span><strong>${t('mic_blocked_title')}</strong> — ${t('mic_blocked_hint')}</span>
    `;
    document.body.prepend(banner);
}

function hideGlobalMicWarning() {
    const banner = document.getElementById('global-mic-warning');
    if (banner) banner.remove();
}
