# Spesifikasi Sistem & Blueprint Desain (Specs)
**Branch Acquisition & Monitoring Portal — Bank Mandiri**
*Multi-Branch Architecture & Branch-Isolated Pipeline System*

---

## 1. Latar Belakang & Masalah
Di lapangan, tim sales dan akuisisi perbankan—mencakup unit payroll, individu/retail, serta 3PI (*Third Party Intermediary*)—menghadapi kendala operasional yang signifikan:
- **Fragmentasi Link Input**: Terlalu banyak link Google Forms terpisah untuk masing-masing produk (individu, giro, payroll, prioritas, merchant), menyebabkan kebingungan dan beban administratif tinggi bagi sales di lapangan.
- **Tingginya Tingkat Kegagalan Tarik Data ORFS**: Kesalahan pengetikan NIP (Nomor Induk Pegawai), ketidaksesuaian format tanggal/nominal, atau kode produk mengakibatkan data akuisisi gugur saat ditarik oleh tim ORFS (*Offices Retail Funding Solution*).
- **Ketidakjelasan Status GMM & New CIF**: Tidak adanya pengecekan instan terhadap status *New CIF* di NBDS membuat sales tidak mengetahui apakah perolehan tersebut memenuhi syarat diakui sebagai GMM (*Gross Margin/Growth Metrics*).
- **Kebutuhan Multi-Cabang (Multi-Branch)**: Setiap kantor cabang memiliki portofolio, pipeline nasabah, dan PIC yang berbeda-beda. Sistem lama tidak mampu memisahkan pipeline per cabang, sehingga data tercampur dan menyulitkan supervisor cabang melakukan monitoring harian.

---

## 2. Visi & Arsitektur Multi-Cabang (*Multi-Branch Architecture*)
Membangun sebuah *all-in-one web portal* modern berbasis **Next.js** yang di-deploy di **Vercel** dengan fondasi **Multi-Cabang Hierarkis**:
1. **Global Branch Selector / Switcher**: Pengguna (Supervisor, BM, Sales, maupun Regional) dapat memilih melihat data **Satu Cabang Spesifik** (misal: *14100 Surabaya Gentengkali*) atau **Konsolidasi Seluruh Cabang Area** (*Area 141 Surabaya Gentengkali*).
2. **Form Intake dengan Routing Cabang**: Form tunggal cerdas (*Dynamic Conditional Intake Form*) mewajibkan pemilihan **Kode Cabang Tujuan**. Setiap data perolehan otomatis diarahkan ke antrean approval dan pipeline cabang yang dipilih.
3. **Pipeline Terisolasi per Cabang**: Tiap cabang memiliki daftar pipeline, tahapan prospek, penugasan PIC, dan checklist pekerjaan yang mandiri dan tidak saling tumpang tindih.
4. **Validasi Instan & Otomasi NIP**: Validasi NIP langsung saat mengetik dengan auto-fill nama sales dan rekomendasi cabang asal. Simulasi NBDS mengecek status *New CIF* (GMM).
5. **Supervisor Batch Closing per Cabang**: Supervisor cabang dapat menutup dan menandai status *Done* kunjungan harian secara kolektif khusus untuk cabang mereka.
6. **Monitoring EDA & GIS Spasial per Cabang**: Peta Leaflet memetakan merchant di sekitar koordinat cabang terpilih, mendeteksi EDC aktif bersales volume rendah, dan menghitung rute kunjungan.
7. **Laporan & Eksekutif One-Pager**: Ekspor PDF 1 halaman A4 dan Excel multi-tab yang dapat difilter per cabang maupun konsolidasi area.

---

## 3. Diagram Alur & Arsitektur Sistem

```mermaid
flowchart TD
    subgraph Header ["🌐 Global Navigation & Context"]
        BranchContext["🏢 Branch Selector Context\n[Area 141 / Cabang Pilihan (e.g. 14100, 14143, dll.)]"]
    end

    subgraph FormIntake ["📝 Modul Form Intake Terpusat (/intake)"]
        F1["Pilih Jenis Perolehan (Individu, Pebisnis, Payroll, Prioritas, Merchant)"]
        F2["Input NIP Sales (Validasi Live & Auto-Fill Nama Sales)"]
        F3["Wajib: Pilih Kode Cabang Tujuan (Dropdown 31 Cabang Area 141)"]
        F4["Submit Data Perolehan"]
        F1 --> F2 --> F3 --> F4
    end

    subgraph BranchRouting ["🔀 Branch Routing & Storage Engine"]
        RouteLogic{"Routing Berdasarkan\nKode Cabang"}
        F4 --> RouteLogic
        RouteLogic -->|"Cabang 14100"| B14100[("Data & Pipeline\nCabang 14100")]
        RouteLogic -->|"Cabang 14143"| B14143[("Data & Pipeline\nCabang 14143")]
        RouteLogic -->|"Cabang Lainnya..."| BOther[("Data & Pipeline\nCabang Terkait...")]
    end

    subgraph BranchViews ["📊 Dashboard Views (Tersaring per Cabang)"]
        V1["✅ Approval Queue Cabang (NBDS / New CIF)"]
        V2["📋 Pipeline & Daily Checklist Cabang"]
        V3["🌙 Night Batch Closing Supervisor Cabang"]
        V4["🗺️ GIS Map & Low-Volume EDC Alert Cabang"]
        V5["📑 Laporan & Export (Per Cabang / Konsolidasi)"]
    end

    BranchContext --> BranchViews
    B14100 & B14143 & BOther -.-> BranchViews
```

---

## 4. Master Data Cabang (Area 141 Surabaya Gentengkali)
Sistem dilengkapi dengan master data jaringan 31 cabang di bawah **Area 141 Surabaya Gentengkali**, dikelompokkan berdasarkan Kelas Cabang (Kls Cab):

```
Area 141: Surabaya Gentengkali (Kanca Induk)
├── Total B1 (Kelas B.1 - Cabang Utama & Besar)
│   ├── 14143 : Surabaya Pahlawan (B.1)
│   ├── 14107 : Surabaya Darmo Permai (B.1)
│   ├── 14108 : Sidoarjo (B.1)
│   └── 14100 : Surabaya Gentengkali (B.1)
│
├── Total B2 (Kelas B.2)
│   ├── 14101 : Surabaya Sungkono (B.2)
│   ├── 14102 : Surabaya Bandara Juanda (B.2)
│   ├── 14135 : Surabaya Menanggal (B.2)
│   ├── 14116 : Surabaya Pakuwon (B.2)
│   └── 14106 : Surabaya Darmo Park (B.2)
│
├── Total B3 (Kelas B.3)
│   ├── 14113 : Surabaya Darmo Indah (B.3)
│   ├── 14136 : Surabaya Citra Raya G-Walk (B.3)
│   ├── 14133 : Surabaya Telkom Ketintang (B.3)
│   ├── 14122 : Sidoarjo Krian (B.3)
│   ├── 14128 : Sidoarjo Sedati (B.3)
│   ├── 14115 : Sidoarjo Gateway (B.3)
│   ├── 14110 : Sidoarjo Pahlawan (B.3)
│   ├── 14117 : Sidoarjo Sepanjang (B.3)
│   ├── 14134 : Surabaya Wiyung (B.3)
│   └── 14114 : Sidoarjo Candi (B.3)
│
└── Total B4 (Kelas B.4 - Cabang Pembantu & Sentra Layanan)
    ├── 14139 : Surabaya Unesa (B.4)
    ├── 14137 : Surabaya Margomulyo (B.4)
    ├── 14125 : Surabaya Tembok Dukuh (B.4)
    ├── 14186 : Sidoarjo Porong (B.4)
    ├── 14109 : Surabaya Kupang Jaya (B.4)
    ├── 14142 : Surabaya Pakuwon Mal (B.4)
    ├── 14183 : Sidoarjo Sarirogo (B.4)
    ├── 14145 : Surabaya Dupak Square (B.4)
    ├── 14148 : Surabaya Lidah Wetan (B.4)
    ├── 14132 : Sidoarjo Gedangan (B.4)
    ├── 14141 : Surabaya Manukan (B.4)
    └── 14177 : Sidoarjo Tulangan (B.4)
```

---

## 5. Rincian Modul & Fitur Aplikasi

### Modul 1: Form Intake Perolehan Terpusat (`/intake`)
- **Field Wajib Pemilihan Cabang**:
  - Dropdown searchable **Kode & Nama Cabang Tujuan** (31 cabang Area 141 yang dikelompokkan rapi per kelas B1–B4).
  - *Smart Auto-fill*: Saat sales mengetik NIP, sistem otomatis menyarankan cabang *home-base* pegawai tersebut, namun tetap dapat diubah jika akuisisi ditujukan untuk cabang mitra lain.
- **Tipe Perolehan Dinamis**:
  1. *Individu* (Tabungan Now, Tabungan Reguler, Deposito Ritel)
  2. *Pebisnis* (Tabungan Bisnis, Giro Rupiah/Valas)
  3. *Payroll (Pipeline)* (Akuisisi korporat, estimasi pegawai, potensi dana kelolaan)
  4. *Prioritas (Pipeline)* (Calon nasabah affluent, estimasi AUM min. Rp 1 Miliar/Rp 500 Juta)
  5. *Merchant OTBR* (Pengajuan EDC baru, Livin' Merchant QRIS, foto toko, estimasi volume)
- **Validasi Cerdas**:
  - Pengecekan NIP real-time (mencegah salah NIP yang membuat data gugur di ORFS).
  - Masking otomatis format mata uang Rupiah (`Rp xxx.xxx.xxx`).
  - Dropdown kode produk baku Bank Mandiri.
  - Tanggal akuisisi/kunjungan dengan kalender interaktif.

### Modul 2: Monitoring & Approval Perolehan Cabang (`/approval`)
- **Tampilan Berdasarkan Cabang**:
  - Filter otomatis mengikuti *Branch Context* yang aktif di dashboard.
  - Supervisor hanya melihat dan memproses antrean approval untuk cabang mereka (atau pimpinan area melihat seluruh cabang).
- **Alur Status Perolehan**:
  - `Menunggu Approval`: Data baru masuk setelah NIP & Kode Cabang tervalidasi.
  - `Diterima (GMM)`: Disetujui oleh Supervisor/BM, CIF terkonfirmasi *New CIF* di simulasi NBDS.
  - `Ditolak (NIP/CIF Salah)`: Ditolak dengan catatan revisi yang jelas bagi sales.
  - `Selesai`: Pembukuan/akuisisi tuntas.
- **Simulasi NBDS**: Deteksi instan status nasabah baru (*New CIF*) vs nasabah lama (*Existing CIF*) sebagai syarat mutlak GMM.

### Modul 3: Manajemen Pipeline & Operasional Cabang (`/pipeline`)
- **Pipeline Mandiri & Terisolasi Tiap Cabang**:
  - Tiap cabang mengelola pipeline nasabah dan daftar PIC masing-masing (misal: Cabang 14143 memiliki 15 pipeline, Cabang 14100 memiliki 8 pipeline).
  - Detail tahapan: *Prospecting* → *Pitching* → *Dokumen/Berkas* → *PKS/MoU* → *Live/Akuisisi*.
  - Riwayat kunjungan dan checklist pekerjaan per nasabah.
- **Supervisor Central Batch Closing (Malam Hari)**:
  - Tim sales lapangan hanya melaporkan update via chat.
  - Supervisor membuka menu pipeline cabang di malam hari, memeriksa daftar kunjungan terjadwal hari ini, dan mencentang *Done* secara kolektif per cabang.

### Modul 4: Monitoring EDA, Pemetaan GIS & Rute Kunjungan (`/monitoring-gis`)
- **Indikator Kinerja EDA Cabang**:
  - Metrik KPI per cabang: Portofolio Tabungan, Pertumbuhan Merchant, Aktivitas Livin' Merchant (LVM), dan Penetrasi EDC aktif.
- **Peta Spasial GIS (Leaflet + Marker Clustering)**:
  - Peta otomatis terpusat pada koordinat kantor cabang yang dipilih.
  - Menampilkan sebaran titik merchant di area teritorial cabang tersebut.
  - **Penanda Khusus (Red Flag Alert)**: Marker merah berkedip untuk EDC aktif dengan sales volume rendah (< Rp 5 Juta/bulan atau < 10 transaksi).
  - Drawer detail: CIF, sales volume, MDR, dan tombol instan *"Tambahkan ke Pipeline Intervensi Cabang"*.
- **Optimasi Rute Kunjungan**:
  - Rekomendasi jalur kunjungan terpendek dari kantor cabang terpilih menuju titik-titik merchant bermasalah.

### Modul 5: Katalog Produk Bank Mandiri & Pitch Kit (`/catalog`)
- Direktori produk Mandiri terfilter (Individu, Bisnis, Payroll, Prioritas, Merchant).
- Kalkulator simulasi imbal hasil simpanan dan simulasi komparasi MDR EDC.
- Tombol *'Ajukan Produk Ini'* yang membuka form intake dengan kode produk dan cabang aktif terisi otomatis.

### Modul 6: Laporan Harian & Executive Summary (`/reports`)
- **Pilihan Lingkup Laporan**:
  - Mode Laporan Cabang Tunggal (Laporan operasional untuk Branch Manager).
  - Mode Konsolidasi Area 141 (Laporan ringkas seluruh 31 cabang untuk Pimpinan Area/Pusat).
- **Format Output**:
  - **PDF 1 Halaman A4 (Executive One-Pager)**: Ringkas, pas dicetak, mencakup KPI utama, perolehan tertinggi, dan daftar cabang dengan EDC bermasalah.
  - **Excel Multi-Tab (.xlsx)**:
    - *Sheet 1*: Rekap Performa DPK & EDC per Cabang (B1–B4).
    - *Sheet 2*: Detail Seluruh Pipeline Cabang Terpilih.
    - *Sheet 3*: Master Data Merchant & Status EDC/LVM.

---

## 6. Struktur Data & Entitas Utama (TypeScript Schema)

```typescript
// Entitas Cabang Bank Mandiri
export interface BankBranch {
  kodeCabang: string;       // e.g. "14100", "14143"
  namaCabang: string;       // e.g. "Surabaya Gentengkali", "Surabaya Pahlawan"
  areaKode: string;         // e.g. "141"
  areaNama: string;         // e.g. "Surabaya Gentengkali"
  kelasCabang: "B.1" | "B.2" | "B.3" | "B.4";
  alamat: string;
  telepon: string;
  koordinat: {
    lat: number;
    lng: number;
  };
}

// Entitas Master Pegawai & Sales
export interface SalesOfficer {
  nip: string;              // e.g. "198701012015011001"
  nama: string;             // e.g. "Budi Santoso"
  role: "Sales Individu" | "Sales Payroll" | "Sales Prioritas" | "Merchant Officer";
  homeKodeCabang: string;   // e.g. "14143"
  homeNamaCabang: string;   // e.g. "Surabaya Pahlawan"
}

// Entitas Perolehan (Submission) dengan Routing Cabang
export interface AcquisitionSubmission {
  id: string;
  timestamp: string;
  nip: string;
  namaSales: string;
  
  // Routing Cabang
  kodeCabang: string;       // e.g. "14100" (Cabang yang dituju)
  namaCabang: string;       // e.g. "Surabaya Gentengkali"
  kelasCabang: "B.1" | "B.2" | "B.3" | "B.4";
  
  jenisPerolehan: "INDIVIDU" | "PEBISNIS" | "PAYROLL" | "PRIORITAS" | "MERCHANT_OTBR";
  namaNasabah: string;
  cif?: string;
  kodeProduk: string;
  namaProduk: string;
  nominal?: number;
  estimasiKaryawan?: number; // Khusus payroll
  estimasiAum?: number;      // Khusus prioritas
  tipeEdc?: string;          // Khusus merchant
  statusApproval: "MENUNGGU" | "DITERIMA_GMM" | "DITOLAK_NIP" | "SELESAI";
  statusNbds: "NEW_CIF" | "EXISTING_CIF" | "UNVERIFIED";
  catatan?: string;
}

// Entitas Pipeline Cabang (Isolated per Cabang)
export interface BranchPipeline {
  id: string;
  kodeCabang: string;       // Terikat ke cabang tertentu
  namaCabang: string;
  namaNasabah: string;
  kategori: "PAYROLL" | "PRIORITAS" | "PEBISNIS" | "MERCHANT";
  tahap: "PROSPECTING" | "PITCHING" | "DOKUMEN" | "MOU" | "AKUISISI";
  picNip: string;
  picNama: string;
  tanggalKunjungan: string;
  statusKunjungan: "SCHEDULED" | "DONE" | "RESCHEDULED";
  checklist: {
    id: string;
    deskripsi: string;
    selesai: boolean;
  }[];
  riwayatKunjungan: {
    tanggal: string;
    catatan: string;
    pic: string;
  }[];
}

// Entitas Merchant & Status EDC per Cabang
export interface MerchantGeoData {
  id: string;
  namaToko: string;
  pemilik: string;
  cif: string;
  area: string;
  kodeCabang: string;       // Relasi ke kantor cabang pembina
  namaCabang: string;
  lat: number;
  lng: number;
  statusEdc: "AKTIF" | "TIDAK_AKTIF" | "QRIS_ONLY";
  salesVolumeBulanan: number;
  jumlahTransaksi: number;
  mdrPersen: number;
  isBermasalah: boolean;    // Flagged jika statusEdc == "AKTIF" && salesVolumeBulanan < 5_000_000
}
```

---

## 7. Rencana Implementasi & Tech Stack
- **Framework**: Next.js 14+ (App Router), React, TypeScript.
- **Styling & UI**: Tailwind CSS, Lucide React (Icons), Radix UI.
- **Peta & GIS**: Leaflet, React-Leaflet, Leaflet MarkerCluster (koordinat Surabaya & Sidoarjo).
- **Export Engine**: SheetJS (`xlsx`) untuk laporan multi-tab Excel, CSS `@media print` untuk PDF A4 One-Pager.
- **State & Store**: Multi-Branch Context State dengan LocalStorage Persistence & Preloaded Seed Data 31 Cabang Area 141.
- **Deployment**: Vercel Platform.
