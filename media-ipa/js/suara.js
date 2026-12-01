// ---- SUARA (VOICE-OVER) ----
// Isi tiap '' dengan path file suara. Kosong = tanpa suara (game tetap jalan).
// Teks dan suara berjalan bersamaan; kalimat berikutnya menunggu suara selesai.
const SUARA = {
    // Intro ARIS (urut sesuai kalimat)
    intro: [
        'assets/music/intro1.mp3', // 1. "Haii saya ARIS , Disini aku akan memperkenalkan kamu dengan planet yang akan kita amati!"
        'assets/music/intro2.mp3', // 2. "Namun disini kita akan mengamati terjadinya gerhana"
        'assets/music/intro3.mp3', // 3. "Ini adalah Matahari, sumber cahaya utama kita."
        'assets/music/intro4.mp3', // 4. "Ini adalah Bumi, tempat kita tinggal."
        'assets/music/intro5.mp3', // 5. "Ini adalah Bulan, satelit alami Bumi."
        'assets/music/intro6.mp3', // 6. "Kamu bisa menggeser Bumi dan Bulan sendiri, atau tekan tombol Mode untuk melihat mereka mengorbit otomatis."
        'assets/music/intro7.mp3', // 7. "Setiap kali kamu menemukan gerhana, aku akan muncul lagi untuk menjelaskannya!"
        'assets/music/intro8.mp3'  // 8. "Sekarang! ayo kita bermain mencari letak bagaimana gerhana bisa terjadi"
    ],

    // Menu "Tujuan Belajar" (satu suara per halaman TUJUAN_PAGES)
    tujuan: [
        'assets/music/intro27.mp3', // halaman 1: Identitas media + Tujuan pembelajaran
        'assets/music/intro28.mp3'  // halaman 2: Cara menggunakan media + Manfaat media
    ],

    // Penjelasan lengkap ARIS saat gerhana PERTAMA KALI muncul (3 kalimat tiap jenis)
    solarSebagian: [
        'assets/music/intro9.mp3', // "Lihat! Bulan berada di antara Matahari dan Bumi. Inilah gerhana Matahari."
        'assets/music/intro10.mp3', // "Bulan baru menutupi sebagian cahaya Matahari, jadi ini gerhana Matahari sebagian."
        'assets/music/intro11.mp3'  // kalimat 3 versi MANUAL: "Coba geser Bulan sampai ketiganya tepat lurus!"
    ],
    solarSebagianOrbit: 'assets/music/intro12.mp3', // kalimat 3 versi ORBIT: "Perhatikan, kalau ketiganya tepat lurus, gerhananya jadi total."
    solarTotal: [
        'assets/music/intro13.mp3', // "Gerhana Matahari total, Bulan tepat menutupi seluruh cakram Matahari."
        'assets/music/intro14.mp3', // "Orang di Bumi yang berada di bayangan Bulan akan melihat siang hari menjadi gelap sesaat."
        'assets/music/intro15.mp3'  // "Urutannya: Matahari, Bulan, lalu Bumi, tepat dalam satu garis lurus."
    ],
    lunarSebagian: [
        'assets/music/intro16.mp3', // "Sekarang Bumi berada di antara Matahari dan Bulan. Inilah gerhana Bulan."
        'assets/music/intro17.mp3', // "Bayangan Bumi baru menutupi sebagian Bulan, jadi ini gerhana Bulan sebagian."
        'assets/music/intro18.mp3'  // kalimat 3 versi MANUAL: "Coba geser Bulan sampai masuk penuh ke bayangan Bumi!"
    ],
    lunarSebagianOrbit: 'assets/music/intro19.mp3', // kalimat 3 versi ORBIT: "Kalau Bulan masuk penuh ke bayangan Bumi, gerhananya jadi total."
    lunarTotal: [
        'assets/music/intro20.mp3', // "Gerhana Bulan total! Seluruh Bulan masuk ke dalam bayangan Bumi."
        'assets/music/intro21.mp3', // "Bulan tidak gelap gulita, tapi tampak kemerahan karena cahaya Matahari dibelokkan atmosfer Bumi."
        'assets/music/intro22.mp3'  // "Gerhana Bulan terjadi saat purnama dan bisa dilihat dari sisi Bumi yang sedang malam."
    ],

    // Kalimat singkat saat gerhana yang sama muncul lagi
    singkat: {
        solarSebagian: 'assets/music/intro23.mp3', // "Gerhana Matahari sebagian lagi! Bulan ada di antara Matahari dan Bumi."
        solarTotal: 'assets/music/intro24.mp3',    // "Gerhana Matahari total lagi! Bulan ada di antara Matahari dan Bumi."
        lunarSebagian: 'assets/music/intro25.mp3', // "Gerhana Bulan sebagian lagi! Bumi ada di antara Matahari dan Bulan."
        lunarTotal: 'assets/music/intro26.mp3'     // "Gerhana Bulan total lagi! Bumi ada di antara Matahari dan Bulan."
    },

    // ARIS di tengah layar setelah semua gerhana ditemukan (pembuka kuis)
    kuisIntro: 'assets/music/intro29.mp3',  // isi dengan path suara, teksnya ada di KUIS_INTRO_TEXT

    // Suara membacakan tiap soal (urutan sama dengan KUIS_SOAL, 1 path per soal)
    kuisSoal: ['assets/music/intro30.mp3', 'assets/music/intro31.mp3', 'assets/music/intro32.mp3', 'assets/music/intro33.mp3', 'assets/music/intro34.mp3', 'assets/music/intro35.mp3', 'assets/music/intro36.mp3', 'assets/music/intro37.mp3'],

    // Suara ARIS di layar hasil kuis (teksnya ada di KUIS_HASIL)
    kuisHasil: { tinggi: 'assets/music/intro38.mp3', sedang: 'assets/music/intro39.mp3', rendah: 'assets/music/intro40.mp3' },

    // Narasi setelah menjawab (1 path per soal, urutan sama dengan KUIS_SOAL)
    kuisBenar: ['assets/music/intro41.mp3', 'assets/music/intro43.mp3', 'assets/music/intro45.mp3', 'assets/music/intro47.mp3', 'assets/music/intro49.mp3', 'assets/music/intro51.mp3', 'assets/music/intro53.mp3', 'assets/music/intro55.mp3'],   // penguatan: "jawaban itu benar"
    kuisSalah: ['assets/music/intro42.mp3', 'assets/music/intro44.mp3', 'assets/music/intro46.mp3', 'assets/music/intro48.mp3', 'assets/music/intro50.mp3', 'assets/music/intro52.mp3', 'assets/music/intro54.mp3', 'assets/music/intro56.mp3'],   // pembenaran: menjelaskan jawaban yang benar

    // Efek suara jawaban (diputar sebelum narasi)
    sfx: { 
         benar: 'assets/music/benar.mp3',
         salah: 'assets/music/salah.mp3' ,
         mulai: 'assets/music/soundfx.mp3'
        }
};

// Jeda (ms) antara efek benar/salah dan narasi ARIS. 0 = langsung menyambung, negatif = mulai lebih awal.
const KUIS_JEDA_NARASI = 0;
