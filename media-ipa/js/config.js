// ---- Konstanta (sudut dalam radian, dilihat dari Bumi) ----
const SUN_R = 0.17;      // jari-jari tampak Matahari (lebih kecil dari Bulan supaya gerhana total mudah terjadi)
const MOON_R = 0.26;     // jari-jari tampak Bulan
const SHADOW_R = 0.60;   // jari-jari bayangan Bumi (di posisi Bulan)
const LAT_AMP = 0.5;     // kemiringan orbit Bulan (sengaja dilebihkan agar terlihat)
const NODE = 0.6;        // arah garis simpul orbit Bulan
const EARTH_W = 0.045;   // kecepatan pergeseran musim gerhana (rad/detik)
const MOON_W = 0.9;      // kecepatan Bulan mengitari Bumi (rad/detik)
const VIEW_K = 105;      // piksel per radian pada panel "Dari Bumi"
const VIEW_SIZE = 260;   // ukuran panel "Dari Bumi"
const SPEED_MIN = 0.25;
const SPEED_MAX = 3;
const SLIDER_W = 160;

// ---- Bumi 3D ----
const EARTH_TEX = 192;            // resolusi render Bumi (piksel)
const EARTH_TILT = 23.4;          // kemiringan sumbu Bumi (derajat)
const EARTH_SPIN = 0.4;           // kecepatan rotasi Bumi (rad/detik)
const EARTH_SIZE_FALLBACK = 150;  // diameter Bumi di layar kalau bumi.png tidak ada

// ---- Matahari 3D ----
const SUN_TEX = 256;              // resolusi render Matahari (piksel)
const SUN_TILT = 7.25;            // kemiringan sumbu Matahari (derajat)
const SUN_SPIN = 0.06;            // kecepatan rotasi Matahari (rad/detik), sengaja pelan
const SUN_SIZE_FALLBACK = 220;    // diameter Matahari di layar kalau sun.png tidak ada
const SUN_SCALE = 0.62;           // ukuran Matahari relatif terhadap sun.png (sebelumnya 0.8)
const SUN_GLOW = 2.4;             // diameter lapisan cahaya = diameter Matahari x angka ini
// ---- ARIS (astrounut.png baru): batas isi gambar dalam piksel asli 742x927 ----
const ARIS_IMG = { w: 742, h: 927, top: 46, left: 80, right: 630, crop: 640 };  // crop = garis layar bawah (kaki tak tampak)
const ARIS_INTRO_SIZE = 0.62;     // tinggi badan ARIS saat intro (pecahan tinggi layar), perbesar kalau mau lebih besar
const ARIS_GAME_SIZE = 0.48;      // tinggi badan ARIS saat menjelaskan gerhana
const SUN_LIMB = 0.6;             // kuat pengelapan di tepi cakram (0 = rata)
