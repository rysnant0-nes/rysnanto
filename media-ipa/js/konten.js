// ---- TEKS "TUJUAN BELAJAR" (menu awal) ----
const TUJUAN_PAGES = [
    'IDENTITAS MEDIA\n' +
    'Mata pelajaran: IPAS\n' +
    'Fase: C (Kelas VI SD/MI)\n' +
    'Topik: Gerhana Matahari dan Gerhana Bulan\n\n' +
    'TUJUAN PEMBELAJARAN\n' +
    '1.  Murid dapat menganalisis posisi Matahari, Bumi, dan Bulan saat terjadi gerhana matahari , gerhana bulan melalui eksplorasi simulasi interaktif benda langit dengan tepat',
    

    'CARA MENGGUNAKAN MEDIA\n' +
    '1. Tekan "Main Sekarang" dan simak penjelasan Aris.\n' +
    '2. Seret Bumi dan Bulan sampai terjadi gerhana.\n' +
    '3. Temukan kedua jenis gerhana, lalu kerjakan kuis.\n\n' +
    'MANFAAT MEDIA\n' +
    'Membantu Murid membayangkan posisi benda langit yang sulit diamati langsung, ' +
    'serta belajar sambil bermain secara mandiri.'
];

// Adegan simulasi saat ARIS menjelaskan jawaban (urutan sama dengan KUIS_SOAL).
// Format 'jenis-level': solar-Total | solar-Sebagian | lunar-Total | lunar-Sebagian.
// Array = adegan berganti di tengah narasi. '' = tanpa ilustrasi. Soal ditambah -> tambah di sini juga.
const KUIS_ADEGAN = [
    'solar-Total',                    // 1. urutan gerhana Matahari
    'lunar-Total',                    // 2. urutan gerhana Bulan
    'solar-Sebagian',                 // 3. gerhana Matahari sebagian
    'solar-Total',                    // 4. gerhana Matahari total
    'lunar-Total',                    // 5. gerhana Bulan total
    'lunar-Total',                    // 6. Bulan kemerahan
    'lunar-Total',                    // 7. gerhana Bulan dilihat dari sisi malam
    ['solar-Total', 'lunar-Total']    // 8. perbedaan kedua gerhana
];

// ---- PEMBUKA KUIS ----
// Muncul sekali setelah semua gerhana ini pernah dijelaskan ARIS. Format kunci: 'jenis-level'.
// Kurangi isinya untuk membuatnya lebih mudah.
const QUIZ_REQUIRED = ['solar-Sebagian', 'solar-Total', 'lunar-Sebagian', 'lunar-Total'];
const KUIS_INTRO_TEXT = 'Hebat! Kamu sudah menemukan semua jenis gerhana. ' +
    'Sekarang aku ingin menguji pemahamanmu. Siap menjawab pertanyaan dari aku?';
const KUIS_BUTTON_TEXT = 'Mulai Kuis';

// ---- SOAL KUIS ----
// opsi: pilihan (diacak) | jawab: nomor opsi yang benar, mulai 0 | benar/salah: teks penjelasan (+ SUARA.kuisBenar/kuisSalah)
// Kalau jumlah soal berubah, sesuaikan SUARA.kuisSoal, kuisBenar, kuisSalah, dan KUIS_ADEGAN.
const KUIS_SOAL = [
    {
        q: 'Saat terjadi gerhana Matahari, bagaimana urutan posisi benda langitnya?',
        opsi: ['Matahari, Bulan, Bumi',
               'Matahari, Bumi, Bulan',
               'Bumi, Matahari, Bulan',
               'Bulan, Matahari, Bumi'],
        jawab: 0,
        benar: 'Tepat sekali! Saat gerhana Matahari, urutannya Matahari, Bulan, lalu Bumi. Bulan berada di tengah dan menutupi cahaya Matahari.',
        salah: 'Belum tepat. Jawaban yang benar adalah Matahari, Bulan, Bumi. Bulan berada di antara Matahari dan Bumi, sehingga menutupi cahaya Matahari.'
    },
    {
        q: 'Saat terjadi gerhana Bulan, bagaimana urutan posisi benda langitnya?',
        opsi: ['Matahari, Bumi, Bulan',
               'Matahari, Bulan, Bumi',
               'Bulan, Matahari, Bumi',
               'Bumi, Bulan, Matahari'],
        jawab: 0,
        benar: 'Benar! Saat gerhana Bulan, urutannya Matahari, Bumi, lalu Bulan. Bumi berada di tengah, jadi Bulan masuk ke bayangan Bumi.',
        salah: 'Belum tepat. Jawaban yang benar adalah Matahari, Bumi, Bulan. Bumi berada di antara Matahari dan Bulan, sehingga Bulan masuk ke bayangan Bumi.'
    },
    {
        q: 'Gerhana Matahari sebagian terjadi ketika ...',
        opsi: ['Bulan hanya menutupi sebagian cahaya Matahari',
               'Bulan menutupi seluruh cakram Matahari',
               'Seluruh Bulan masuk ke bayangan Bumi',
               'Bumi berada di antara Matahari dan Bulan'],
        jawab: 0,
        benar: 'Hebat! Gerhana Matahari sebagian terjadi saat Bulan baru menutupi sebagian cahaya Matahari.',
        salah: 'Belum tepat. Gerhana Matahari sebagian terjadi saat Bulan hanya menutupi sebagian cahaya Matahari. Kalau ketiganya tepat lurus, barulah gerhananya total.'
    },
    {
        q: 'Gerhana Matahari total terjadi ketika ...',
        opsi: ['Bulan menutupi seluruh cakram Matahari',
               'Bulan hanya menutupi sebagian Matahari',
               'Bumi menutupi sebagian Bulan',
               'Matahari berada di antara Bumi dan Bulan'],
        jawab: 0,
        benar: 'Betul sekali! Pada gerhana Matahari total, Bulan tepat menutupi seluruh cakram Matahari.',
        salah: 'Belum tepat. Pada gerhana Matahari total, Matahari, Bulan, dan Bumi tepat dalam satu garis lurus, dan Bulan menutupi seluruh cakram Matahari.'
    },
    {
        q: 'Gerhana Bulan total terjadi ketika ...',
        opsi: ['Seluruh Bulan masuk ke dalam bayangan Bumi',
               'Hanya sebagian Bulan masuk ke bayangan Bumi',
               'Bulan menutupi seluruh cakram Matahari',
               'Bulan berada di antara Matahari dan Bumi'],
        jawab: 0,
        benar: 'Benar! Gerhana Bulan total terjadi saat seluruh Bulan masuk ke dalam bayangan Bumi.',
        salah: 'Belum tepat. Gerhana Bulan total terjadi saat seluruh Bulan masuk ke bayangan Bumi. Kalau baru sebagian yang masuk, itu gerhana Bulan sebagian.'
    },
    {
        q: 'Saat gerhana Bulan total, Bulan tampak kemerahan karena ...',
        opsi: ['Cahaya Matahari dibelokkan oleh atmosfer Bumi',
               'Bulan memancarkan cahaya merahnya sendiri',
               'Bulan tertutup oleh Matahari',
               'Bayangan Bulan jatuh ke Bumi'],
        jawab: 0,
        benar: 'Pintar! Bulan tampak kemerahan karena cahaya Matahari dibelokkan oleh atmosfer Bumi.',
        salah: 'Belum tepat. Bulan tidak gelap gulita, tapi tampak kemerahan karena cahaya Matahari dibelokkan oleh atmosfer Bumi.'
    },
    {
        q: 'Gerhana Bulan dapat dilihat dari bagian Bumi yang ...',
        opsi: ['Sedang malam',
               'Sedang siang',
               'Hanya di khatulistiwa',
               'Hanya di kutub'],
        jawab: 0,
        benar: 'Tepat! Gerhana Bulan terjadi saat purnama dan bisa dilihat dari sisi Bumi yang sedang malam.',
        salah: 'Belum tepat. Gerhana Bulan bisa dilihat dari sisi Bumi yang sedang malam.'
    },
    {
        q: 'Pernyataan yang benar tentang perbedaan kedua gerhana adalah ...',
        opsi: ['Gerhana Matahari: Bulan menutupi Matahari. Gerhana Bulan: Bulan masuk ke bayangan Bumi.',
               'Gerhana Matahari: Bumi menutupi Bulan. Gerhana Bulan: Bulan menutupi Matahari.',
               'Keduanya terjadi karena Bumi berada di antara Matahari dan Bulan.',
               'Keduanya terjadi karena Bulan berada di antara Matahari dan Bumi.'],
        jawab: 0,
        benar: 'Mantap! Gerhana Matahari terjadi karena Bulan menutupi Matahari, sedangkan gerhana Bulan terjadi karena Bulan masuk ke bayangan Bumi.',
        salah: 'Belum tepat. Gerhana Matahari urutannya Matahari, Bulan, Bumi. Gerhana Bulan urutannya Matahari, Bumi, Bulan.'
    }
];

// Pesan ARIS di layar hasil (berdasarkan persentase nilai)
const KUIS_HASIL = {
    tinggi: 'Luar biasa! Kamu sudah paham tentang gerhana Matahari dan gerhana Bulan.',   // nilai 80 ke atas
    sedang: 'Bagus! Coba amati simulasinya lagi untuk bagian yang masih keliru.',          // nilai 50 - 79
    rendah: 'Jangan menyerah! Ayo amati simulasinya lagi, lalu coba kuisnya sekali lagi.'  // di bawah 50
};
