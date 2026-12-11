# Foto's

Alle foto's in StudieKompas komen van [Wikimedia Commons](https://commons.wikimedia.org) en hebben een vrije licentie
(CC0, publiek domein, CC BY of CC BY-SA). Bij elke foto staat in de app de maker en licentie, met een link naar de bron.

## Opnieuw ophalen of een foto vervangen

```bash
# 1. Zoeken: schrijft per zoekterm een JSON met kandidaten en een contactvel (JPG) om uit te kiezen
python3 scripts/fotos/zoek.py .cache/fotos "Academiegebouw Groningen" "TU Delft Aula"

# 2. Kies in scripts/fotos/keuzes.json per sleutel het zoekresultaat ("bestand") en het nummer van de foto ("nr")

# 3. Downloaden: maakt public/fotos/<sleutel>-800.webp en -1600.webp en werkt src/data/fotos.json bij
#    (keuzes.json moet naast de zoekresultaten staan)
cp scripts/fotos/keuzes.json .cache/fotos/
python3 scripts/fotos/download.py .cache/fotos/keuzes.json public/fotos src/data/fotos
```

Wikimedia beperkt het aantal verzoeken; de scripts wachten zo lang als de server aangeeft (Retry-After).

## Verantwoording

| Sleutel | Maker | Licentie | Bron |
|---|---|---|---|
| `bibliotheek` | Diliff | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Long_Room_Interior,_Trinity_College_Dublin,_Ireland_-_Diliff.jpg) |
| `campus` | Wutsje | CC BY-SA 3.0 | [bron](https://commons.wikimedia.org/wiki/File:20090529_Academiegebouw_Groningen_NL.jpg) |
| `cellen` | ZEISS Microscopy from Germany | CC BY 2.0 | [bron](https://commons.wikimedia.org/wiki/File:Rat_primary_cortical_neuron_culture,_deconvolved_z-stack_overlay_(30614937102).jpg) |
| `code` | luis gomes | CC0 | [bron](https://commons.wikimedia.org/wiki/File:Pexels-luis-gomes-546819.jpg) |
| `collegezaal` | Mecanoo | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Library_Delft_6.jpg) |
| `economie` | Michielverbeek | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Rotterdam,_de_Erasmusbrug_en_de_Kop_van_Zuid_IMG_0684_2022-03-27_20.24.jpg) |
| `energie` | Kim Hansen | CC BY-SA 3.0 | [bron](https://commons.wikimedia.org/wiki/File:Middelgrunden_wind_farm_2009-07-01_edit_filtered.jpg) |
| `festival` | Adam Kliczek | CC BY-SA 3.0 pl | [bron](https://commons.wikimedia.org/wiki/File:Ursynalia_2012,_Luxtorpeda,_publiczno%C5%9B%C4%87_01.jpg) |
| `fietsen` | Fons Heijnsbroek | CC0 | [bron](https://commons.wikimedia.org/wiki/File:A_photo_of_students_walking_over_the_bridge_on_the_campus_Roeterseiland,_Amsterdam;_high_resolution_image_by_FotoDutch_in_June_2013.jpg) |
| `heelal` | Palonitor | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Kom%C3%A9ta_C-2020_F3_(NEOWISE).jpg) |
| `japan` | Basile Morin | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Torii_path_with_lantern_at_Fushimi_Inari_Taisha_Shrine,_Kyoto,_Japan.jpg) |
| `kamer` | Kleon3 | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:2020_The_Student_Hotel_Maastricht_09.jpg) |
| `lab` | Nkij | CC BY 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Baffled_LIGO_Scientists.jpg) |
| `lezen` | Diliff | CC BY 2.5 | [bron](https://commons.wikimedia.org/wiki/File:NYC_Public_Library_Research_Room_Jan_2006-1-_3.jpg) |
| `museum` | Hnapel | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Rijksmuseum_Eregalerij_met_Nachtwacht_01.jpg) |
| `natuur` | Dietmar Rabich | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:D%C3%BClmen,_B%C3%B6rnste,_Waldweg_--_2015_--_4649.jpg) |
| `politiek` | Colin | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Scottish_Parliament_Debating_Chamber_1.jpg) |
| `recht` | Kasteelbeer | CC BY-SA 3.0 nl | [bron](https://commons.wikimedia.org/wiki/File:Vredespaleis-voor.jpg) |
| `rechtszaal` | Diliff | CC BY-SA 3.0 | [bron](https://commons.wikimedia.org/wiki/File:Supreme_Court_of_the_United_Kingdom,_Court_1_Interior,_London,_UK_-_Diliff.jpg) |
| `robot` | Ralf Roletschek | CC BY 3.0 | [bron](https://commons.wikimedia.org/wiki/File:13-06-28-robocup-eindhoven-067.jpg) |
| `rome` | Jebulon | CC0 | [bron](https://commons.wikimedia.org/wiki/File:Forum_Romanum_through_Arch_of_Septimius_Severus_Forum_Romanum_Rome.jpg) |
| `samenwerken` | Wolfmann | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Universitetet_i_S%C3%B8r%C3%B8st-Norge_USN_Campus_Vestfold_BAKKENTEIGEN_Horten_University_of_South-Eastern_Norway_(HiVe_Architects_Lille_Fr%C3%B8en_2010)_INTERIOR_Entrance_Glass_wall_Students_Kafe_Amfi_Mezzanine_etc_2023-08-16_IMG_0250.jpg) |
| `stad-amsterdam` | Massimo Catarinella | CC BY-SA 3.0 | [bron](https://commons.wikimedia.org/wiki/File:KeizersgrachtReguliersgrachtAmsterdam.jpg) |
| `stad-delft` | Sandra Fauconnier | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Edit-a-thon_expeditions_and_scientific_laws_-_TU_Delft_Library_-_18_October_2014_01.jpg) |
| `stad-eindhoven` | Wolkenbrij | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:TUe,_Eindhoven_University_of_Technology,_Atlas,_Main_Building.jpg) |
| `stad-enschede` | W.J. Maaskant | CC BY 2.0 nl | [bron](https://commons.wikimedia.org/wiki/File:Universiteit_Twente_Carillon_2005-07-12.jpg) |
| `stad-groningen` | Wenkbrauwalbatros | CC BY-SA 3.0 | [bron](https://commons.wikimedia.org/wiki/File:Hoge_der_Aa2.jpg) |
| `stad-leiden` | AWossink | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Oude_Sterrewacht,_Leiden.jpg) |
| `stad-maastricht` | Berthold Werner | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Maastricht_Vrijthof_15_BW_2017-08-19_12-06-24.jpg) |
| `stad-nijmegen` | Marc Ryckaert (MJJR) | CC BY-SA 3.0 nl | [bron](https://commons.wikimedia.org/wiki/File:Nijmegen_Waalbrug_R01.jpg) |
| `stad-rotterdam` | Michielverbeek | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Rotterdam,_de_Erasmusbrug_met_de_Kop_van_Zuid_foto3_2015-08-02_20.48.jpg) |
| `stad-tilburg` | Clau Suanne2 | Public domain | [bron](https://commons.wikimedia.org/wiki/File:TilburgUniversityCampus_2.jpg) |
| `stad-utrecht` | Michielverbeek | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Utrecht,_de_Domtoren_(RM36075)_vanaf_de_Oudegracht_230_ongeveer_foto5_2015-11-01_08.56.jpg) |
| `stad-wageningen` | Van Gooien | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Wageningen_Campus_augustus2017.jpg) |
| `sterren` | Adam Evans | CC BY 2.0 | [bron](https://commons.wikimedia.org/wiki/File:Andromeda_Galaxy_(with_h-alpha).jpg) |
| `studeren` | Van Gooien | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Forum_students.jpg) |
| `techniek` | Madmaximo | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:DUT17.jpg) |
| `theater` | Kritzolina | CC BY-SA 4.0 | [bron](https://commons.wikimedia.org/wiki/File:Nomfusi_in_Munich_2022_07.jpg) |
| `wadden` | Ralf Roletschek | CC BY-SA 3.0 | [bron](https://commons.wikimedia.org/wiki/File:13-09-29-nordfriesisches-wattenmeer-RalfR-15.jpg) |
| `ziekenhuis` | Sklifosovsky Insitute | CC BY 4.0 | [bron](https://commons.wikimedia.org/wiki/File:%D0%9D%D0%B5%D0%B9%D1%80%D0%BE%D1%85%D0%B8%D1%80%D1%83%D1%80%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B0%D1%8F_%D0%BE%D0%BF%D0%B5%D1%80%D0%B0%D1%86%D0%B8%D1%8F_%D0%B2_%D0%98%D0%BD%D1%81%D1%82%D0%B8%D1%82%D1%83%D1%82%D0%B5_%D0%A1%D0%BA%D0%BB%D0%B8%D1%84%D0%BE%D1%81%D0%BE%D0%B2%D1%81%D0%BA%D0%BE%D0%B3%D0%BE.jpg) |
