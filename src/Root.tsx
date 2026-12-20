import React from "react";
import { Composition } from "remotion";
import { StarterTest, STARTER_FRAMES } from "./videos/_starter/test/StarterTest";
import { Dutchman, DUTCHMAN_FRAMES } from "./videos/dutchman/Dutchman";
import { Kuntilanak, KUNTILANAK_FRAMES } from "./videos/kuntilanak/Kuntilanak";
import { KuntilanakEp2, KUNTILANAK_EP2_FRAMES } from "./videos/kuntilanak-ep2/KuntilanakEp2";
import { PocongPosRonda, POCONG_POS_RONDA_FRAMES } from "./videos/pocong-pos-ronda/PocongPosRonda";
import { TuyulAngkringan, TUYUL_ANGKRINGAN_FRAMES } from "./videos/stok-ep01-tuyul-angkringan/TuyulAngkringan";
import { PocongKuburan, POCONG_KUBURAN_FRAMES } from "./videos/stok-ep02-pocong-kuburan/PocongKuburan";
import { KuntilanakStasiun, KUNTILANAK_STASIUN_FRAMES } from "./videos/stok-ep03-kuntilanak-stasiun/KuntilanakStasiun";
import { SundelBolongRumahKosong, SUNDEL_BOLONG_RUMAH_KOSONG_FRAMES } from "./videos/stok-ep04-sundel-bolong-rumah-kosong/SundelBolongRumahKosong";
import { WeweGombelKebunPisang, WEWE_GOMBEL_KEBUN_PISANG_FRAMES } from "./videos/stok-ep07-wewe-gombel-kebun-pisang/WeweGombelKebunPisang";
import { SilumanUlarWarungNasiGoreng, SILUMAN_ULAR_WARUNG_NASI_GORENG_FRAMES } from "./videos/stok-ep10-siluman-ular-warung-nasi-goreng/SilumanUlarWarungNasiGoreng";
import { KuntilanakJembatanBambu, KUNTILANAK_JEMBATAN_BAMBU_FRAMES } from "./videos/stok-ep13-kuntilanak-jembatan-bambu/KuntilanakJembatanBambu";
import { RatuLautDermaga, RATU_LAUT_DERMAGA_FRAMES } from "./videos/stok-ep16-ratu-laut-dermaga/RatuLautDermaga";
import { ArwahGuruPerpustakaan, ARWAH_GURU_PERPUSTAKAAN_FRAMES } from "./videos/stok-ep19-arwah-guru-perpustakaan/ArwahGuruPerpustakaan";
import { OrangBunianHutanLarangan, ORANG_BUNIAN_HUTAN_LARANGAN_FRAMES } from "./videos/stok-ep22-orang-bunian-hutan-larangan/OrangBunianHutanLarangan";
import { JanganMenyisirRambutMalamHari, JANGAN_MENYISIR_RAMBUT_MALAM_HARI_FRAMES } from "./videos/stok-ep25-jangan-menyisir-rambut-malam-hari/JanganMenyisirRambutMalamHari";
import { JanganBukaPayungDiDalamRumah, JANGAN_BUKA_PAYUNG_DI_DALAM_RUMAH_FRAMES } from "./videos/stok-ep28-jangan-buka-payung-di-dalam-rumah/JanganBukaPayungDiDalamRumah";

import { TerowonganCasablanca, TEROWONGAN_CASABLANCA_FRAMES } from "./videos/stok-ep32-terowongan-casablanca/TerowonganCasablanca";
import { JanganPotongKukuMalamHari, JANGAN_POTONG_KUKU_MALAM_HARI_FRAMES } from "./videos/stok-ep37-jangan-potong-kuku-malam-hari/JanganPotongKukuMalamHari";

import { KknDiDesaPenari, KKN_DI_DESA_PENARI_FRAMES } from "./videos/stok-ep39-kkn-di-desa-penari/KknDiDesaPenari";
import { JerukPurut, JERUK_PURUT_FRAMES } from "./videos/stok-ep43-jeruk-purut/JerukPurut";
import { JanganMakanDiAmbangPintu, JANGAN_MAKAN_DI_AMBANG_PINTU_FRAMES } from "./videos/stok-ep46-jangan-makan-di-ambang-pintu/JanganMakanDiAmbangPintu";
import { GunungKawiPesugihan, GUNUNG_KAWI_PESUGIHAN_FRAMES } from "./videos/stok-ep49-gunung-kawi-pesugihan/GunungKawiPesugihan";

import { Film as TikTokEdu01Film, FILM_FRAMES as TikTokEdu01Frames } from "./videos/tiktok-edukasi-ep01-piramida-mammoth/Film";
import { Film as TikTokEdu07Film, FILM_FRAMES as TikTokEdu07Frames } from "./videos/tiktok-edukasi-ep07-beruang-kopral/Film";
import { Film as TikTokEdu04Film, FILM_FRAMES as TikTokEdu04Frames } from "./videos/tiktok-edukasi-ep04-onoda-29-tahun/Film";
import { Film as TikTokEdu10Film, FILM_FRAMES as TikTokEdu10Frames } from "./videos/tiktok-edukasi-ep10-nintendo-kartu/Film";
import { Film as EdukasiKartunEp05Film, FILM_FRAMES as EdukasiKartunEp05Frames } from "./videos/edukasi-kartun-ep05-paus-diadili/Film";
import { Film as EduKartun01Film, FILM_FRAMES as EduKartun01Frames } from "./videos/edukasi-kartun-ep01-kota-menari/Film";
import { Film as EduKartunEp06Film, FILM_FRAMES as EduKartunEp06Frames } from "./videos/edukasi-kartun-ep06-kucing-mata-mata/Film";
import { Film as EduKartunEp07Film, FILM_FRAMES as EduKartunEp07Frames } from "./videos/edukasi-kartun-ep07-ayam-tanpa-kepala/Film";
import { PilotEdukasiCicak, PILOT_EDUKASI_CICAK_FRAMES } from "./videos/pilot-edukasi-cicak/PilotEdukasiCicak";
import { PilotEdukasiCicakV2, PILOT_EDUKASI_CICAK_V2_FRAMES } from "./videos/pilot-edukasi-cicak-v2/PilotEdukasiCicakV2";
import { BanaspatiGarduListrik, BANASPATI_GARDU_LISTRIK_FRAMES } from "./videos/stok-ep14-banaspati-gardu-listrik/BanaspatiGarduListrik";
import { JailangkungRumahTua, JAILANGKUNG_RUMAH_TUA_FRAMES } from "./videos/stok-ep15-jailangkung-rumah-tua/JailangkungRumahTua";
// Register each new short here, e.g.:
// <Composition id="MyShort" component={MyShort} durationInFrames={MY_FRAMES} fps={30} width={1080} height={1920} />
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="StarterTest" component={StarterTest} durationInFrames={STARTER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Dutchman" component={Dutchman} durationInFrames={DUTCHMAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Kuntilanak" component={Kuntilanak} durationInFrames={KUNTILANAK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KuntilanakEp2" component={KuntilanakEp2} durationInFrames={KUNTILANAK_EP2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PocongPosRonda" component={PocongPosRonda} durationInFrames={POCONG_POS_RONDA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TuyulAngkringan" component={TuyulAngkringan} durationInFrames={TUYUL_ANGKRINGAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PocongKuburan" component={PocongKuburan} durationInFrames={POCONG_KUBURAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KuntilanakStasiun" component={KuntilanakStasiun} durationInFrames={KUNTILANAK_STASIUN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="SundelBolongRumahKosong" component={SundelBolongRumahKosong} durationInFrames={SUNDEL_BOLONG_RUMAH_KOSONG_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WeweGombelKebunPisang" component={WeweGombelKebunPisang} durationInFrames={WEWE_GOMBEL_KEBUN_PISANG_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="SilumanUlarWarungNasiGoreng" component={SilumanUlarWarungNasiGoreng} durationInFrames={SILUMAN_ULAR_WARUNG_NASI_GORENG_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KuntilanakJembatanBambu" component={KuntilanakJembatanBambu} durationInFrames={KUNTILANAK_JEMBATAN_BAMBU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RatuLautDermaga" component={RatuLautDermaga} durationInFrames={RATU_LAUT_DERMAGA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ArwahGuruPerpustakaan" component={ArwahGuruPerpustakaan} durationInFrames={ARWAH_GURU_PERPUSTAKAAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="OrangBunianHutanLarangan" component={OrangBunianHutanLarangan} durationInFrames={ORANG_BUNIAN_HUTAN_LARANGAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganMenyisirRambutMalamHari" component={JanganMenyisirRambutMalamHari} durationInFrames={JANGAN_MENYISIR_RAMBUT_MALAM_HARI_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganBukaPayungDiDalamRumah" component={JanganBukaPayungDiDalamRumah} durationInFrames={JANGAN_BUKA_PAYUNG_DI_DALAM_RUMAH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TerowonganCasablanca" component={TerowonganCasablanca} durationInFrames={TEROWONGAN_CASABLANCA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganPotongKukuMalamHari" component={JanganPotongKukuMalamHari} durationInFrames={JANGAN_POTONG_KUKU_MALAM_HARI_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KknDiDesaPenari" component={KknDiDesaPenari} durationInFrames={KKN_DI_DESA_PENARI_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JerukPurut" component={JerukPurut} durationInFrames={JERUK_PURUT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="JanganMakanDiAmbangPintu" component={JanganMakanDiAmbangPintu} durationInFrames={JANGAN_MAKAN_DI_AMBANG_PINTU_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="GunungKawiPesugihan" component={GunungKawiPesugihan} durationInFrames={GUNUNG_KAWI_PESUGIHAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu01" component={TikTokEdu01Film} durationInFrames={TikTokEdu01Frames} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu07" component={TikTokEdu07Film} durationInFrames={TikTokEdu07Frames} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu04" component={TikTokEdu04Film} durationInFrames={TikTokEdu04Frames} fps={30} width={1080} height={1920} />
    <Composition id="TikTokEdu10" component={TikTokEdu10Film} durationInFrames={TikTokEdu10Frames} fps={30} width={1080} height={1920} />
    <Composition id="EdukasiKartunEp05" component={EdukasiKartunEp05Film} durationInFrames={EdukasiKartunEp05Frames} fps={30} width={1080} height={1920} />
    <Composition id="EduKartun01" component={EduKartun01Film} durationInFrames={EduKartun01Frames} fps={30} width={1080} height={1920} />
    <Composition id="EduKartunEp06" component={EduKartunEp06Film} durationInFrames={EduKartunEp06Frames} fps={30} width={1080} height={1920} />
    <Composition id="EduKartunEp07" component={EduKartunEp07Film} durationInFrames={EduKartunEp07Frames} fps={30} width={1080} height={1920} />
    <Composition id="PilotEdukasiCicak" component={PilotEdukasiCicak} durationInFrames={PILOT_EDUKASI_CICAK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PilotEdukasiCicakV2" component={PilotEdukasiCicakV2} durationInFrames={PILOT_EDUKASI_CICAK_V2_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="BanaspatiGarduListrik" component={BanaspatiGarduListrik} durationInFrames={BANASPATI_GARDU_LISTRIK_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="JailangkungRumahTua" component={JailangkungRumahTua} durationInFrames={JAILANGKUNG_RUMAH_TUA_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
