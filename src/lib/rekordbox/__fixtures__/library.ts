/** Fictional Rekordbox export covering real-world edge cases. */
export const FIXTURE_XML = `<?xml version="1.0" encoding="UTF-8"?>

<DJ_PLAYLISTS Version="1.0.0">
  <PRODUCT Name="rekordbox" Version="7.2.18" Company="AlphaTheta"/>
  <COLLECTION Entries="11">
    <TRACK TrackID="1" Name="Night Shift" Artist="Kessa &amp; Finch" Genre="Tech House"
           Kind="MP3 File" TotalTime="372" AverageBpm="126.00" DateAdded="2026-10-01"
           Comments="" Rating="204" Location="file://localhost/C:/Music/Kessa%20-%20Night%20Shift.mp3"
           Tonality="8A">
      <TEMPO Inizio="0.025" Bpm="126.00" Metro="4/4" Battito="1"/>
      <POSITION_MARK Name="" Type="0" Start="0.025" Num="-1"/>
    </TRACK>
    <TRACK TrackID="2" Name="Marlow Vance - Low Light" Artist="" Genre="https://example.com"
           Kind="FLAC File" TotalTime="401" AverageBpm="122.50" DateAdded="2026-10-02"
           Comments="8A - Energy 7" Rating="255" Location="file://localhost/C:/Music/low.flac" Tonality="F#m"/>
    <TRACK TrackID="3" Name="NOISE" Artist="" Genre="" Kind="WAV File" TotalTime="5"
           AverageBpm="0.00" DateAdded="2026-10-03" Comments="" Rating="0"
           Location="file://localhost/C:/Sampler/NOISE.wav" Tonality="7A"/>
    <TRACK TrackID="4" Name="Kick Loop 01" Artist="Loop Co" Genre="Loop Samples" Kind="WAV File"
           TotalTime="16" AverageBpm="128.00" DateAdded="2026-10-03" Comments="" Rating="0"
           Location="file://localhost/C:/Loops/kick01.wav" Tonality="5A"/>
    <TRACK TrackID="5" Name="Night Shift" Artist="Kessa &amp; Finch" Genre="Tech House"
           Kind="MP3 File" TotalTime="372" AverageBpm="126.00" DateAdded="2026-10-04" Comments=""
           Rating="0" Location="file://localhost/C:/Music/copy/Night%20Shift.mp3" Tonality="8A"/>
    <TRACK TrackID="6" Name="Untitled Groove" Artist="" Genre="" Kind="MP3 File" TotalTime="300"
           AverageBpm="124.00" DateAdded="2026-10-05" Comments="" Rating="0"
           Location="file://localhost/C:/Music/untitled.mp3" Tonality=""/>
    <TRACK TrackID="7" Name="A &gt; B (Dub)" Artist="Ode Collective" Genre="Minimal"
           Kind="AIFF File" TotalTime="410" AverageBpm="124.00" DateAdded="2026-10-06"
           Comments="" Rating="102" Location="file://localhost/C:/Music/ab.aiff" Tonality="Dbm"/>
    <TRACK TrackID="8" Name="Raw > Angle" Artist="Hertz Atelier" Genre="Techno" Kind="MP3 File"
           TotalTime="388" AverageBpm="132.00" DateAdded="2026-10-07" Comments="" Rating="0"
           Location="file://localhost/C:/Music/raw.mp3" Tonality="H"/>
    <TRACK TrackID="9" Name="R U Sleepin&#8217;" Artist="Nell Okafor" Genre="UK Garage / Bassline"
           Kind="MP3 File" TotalTime="333" AverageBpm="133.00" DateAdded="2026-10-08" Comments=""
           Rating="51" Location="file://localhost/C:/Music/ru.mp3" Tonality="Ab"/>
    <TRACK TrackID="10" Name="Too Fast" Artist="Speed" Genre="" Kind="MP3 File" TotalTime="200"
           AverageBpm="300.00" DateAdded="2026-10-08" Comments="" Rating="0"
           Location="file://localhost/C:/Music/fast.mp3" Tonality="1A"/>
    <TRACK TrackID="11" Name="Mystery" Artist="Juno Ashby" Genre="House" Kind="MP3 File"
           TotalTime="350" AverageBpm="125.00" DateAdded="2026-10-09" Comments="" Rating="0"
           Location="file://localhost/C:/Music/mystery.mp3" Tonality="10B"/>
  </COLLECTION>
  <PLAYLISTS>
    <NODE Type="0" Name="ROOT" Count="3">
      <NODE Name="Warm Up" Type="1" KeyType="0" Entries="3">
        <TRACK Key="2"/>
        <TRACK Key="1"/>
        <TRACK Key="999"/>
      </NODE>
      <NODE Name="Club" Type="0" Count="1">
        <NODE Name="Peak" Type="1" KeyType="1" Entries="2">
          <TRACK Key="file://localhost/C:/Music/raw.mp3"/>
          <TRACK Key="file://localhost/C:/Music/ab.aiff"/>
        </NODE>
      </NODE>
      <NODE Name="Empty" Type="1" KeyType="0" Entries="0"/>
    </NODE>
  </PLAYLISTS>
</DJ_PLAYLISTS>
`;
