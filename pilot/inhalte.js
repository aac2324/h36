/* Inhalte des Piloten als Daten, getrennt vom App-Code (Inhaltsmodell aus der Projektbeschreibung).
   Baustein-Typen: text, frage (Wissenstest, wird gespeichert), mythos, auswahl und selbsttest (bleiben auf dem Gerät), aufgabe. */
window.PILOT_INHALTE = {
  stand: 'Dezember 2026',

  quellen: {
    bigthree: { titel: 'Wissensfragen nach Lusardi & Mitchell („Big Three“), zusammengefasst beim U.S. Bureau of Labor Statistics', url: 'https://www.bls.gov/opub/mlr/2015/beyond-bls/pdf/gender-gap-in-financial-literacy-transcends-national-borders.pdf' },
    jugend: { titel: 'Bankenverband (Interessenverband): Jugendstudie 2024, 700 Befragte von 14 bis 24', url: 'https://bankenverband.de/files/2024-11/2024%2011%2013%20Jugendstudie%202024_Auswahl_Finanzwissen_Finanzbildung-final.pdf' },
    kaiser: { titel: 'Kaiser, Lusardi, Menkhoff & Urban (2022), Journal of Financial Economics', url: 'https://www.nber.org/papers/w27057' },
    puffer: { titel: 'Ruberton, Gladstone & Lyubomirsky (2016), Emotion', url: 'https://www.repository.cam.ac.uk/bitstream/1810/255023/1/Ruberton_et_al-2016-Emotion-AM.pdf' },
    gender: { titel: 'Bucher-Koenen, Lusardi, Alessie & van Rooij (2017), Journal of Consumer Affairs', url: 'https://www.nber.org/papers/w20793' },
    klontz: { titel: 'Klontz & Britt (2012), Journal of Financial Planning', url: 'https://www.financialplanningassociation.org/article/journal/NOV12-how-clients-money-scripts-predict-their-financial-behaviors' }
  },

  module: [
    {
      id: 'm0', nr: 0, titel: 'Warum Geld Freiheit ist', ziel: 'Finde heraus, wofür du dein Geld eigentlich willst.',
      einheiten: [
        {
          id: 'm0-e1', titel: 'Startcheck', dauer: 3, test: 'vorher', quellen: ['bigthree'],
          bausteine: [
            { typ: 'text', titel: 'Drei Fragen vorab', absaetze: [
              'Kein Test, bei dem du durchfallen kannst. Wir wollen sehen, ob der Kurs etwas bringt. Deshalb kommen dieselben Fragen am Ende noch einmal.',
              '„Weiß ich nicht“ ist eine richtig gute Antwort, wenn sie stimmt. Bitte nicht googeln.' ] },
            { typ: 'frage', id: 'zins', titel: 'Du legst 100 € für 2 % Zinsen im Jahr an und lässt alles liegen. Wie viel hast du nach 5 Jahren?',
              optionen: [[1, 'Mehr als 102 €'], [2, 'Genau 102 €'], [3, 'Weniger als 102 €'], [9, 'Weiß ich nicht']] },
            { typ: 'frage', id: 'inflation', titel: 'Du bekommst 1 % Zinsen im Jahr. Die Preise steigen um 2 %. Was kannst du dir nach einem Jahr von dem Geld kaufen?',
              optionen: [[1, 'Mehr als heute'], [2, 'Genauso viel wie heute'], [3, 'Weniger als heute'], [9, 'Weiß ich nicht']] },
            { typ: 'frage', id: 'streuung', titel: 'Stimmt das? „Die Aktie einer einzelnen Firma ist meist sicherer als ein Fonds mit vielen Aktien.“',
              optionen: [[1, 'Stimmt'], [2, 'Stimmt nicht'], [9, 'Weiß ich nicht']] },
            { typ: 'text', titel: 'Das war’s schon', absaetze: [
              'Die Auflösung verraten wir noch nicht, sonst wäre der Vergleich am Ende unfair. Die Themen kommen alle im Kurs vor.' ] }
          ]
        },
        {
          id: 'm0-e2', titel: 'Dein Warum', dauer: 5, quellen: ['puffer'],
          bausteine: [
            { typ: 'text', titel: 'Geld ist kein Ziel. Es gibt dir Möglichkeiten.', absaetze: [
              'Dein Handy geht kaputt, und du kannst es ersetzen, ohne jemanden zu fragen. Der Nebenjob ist mies, und du kannst kündigen, weil die nächsten Wochen bezahlt sind. Freund:innen fahren weg, und du kannst mit.',
              'In allen drei Fällen geht es nicht ums Reichsein. Es geht darum, dass du wählen kannst.' ] },
            { typ: 'text', titel: 'Schon ein kleiner Puffer zählt', absaetze: [
              'Forschende haben bei 585 Bankkund:innen in Großbritannien verglichen, wie viel Geld sofort verfügbar auf dem Konto liegt und wie zufrieden sie sind.',
              'Wer mehr verfügbares Geld hatte, fühlte sich finanziell sicherer und war zufriedener. Das galt auch dann, wenn man Einkommen, Schulden und Geldanlagen herausrechnete.',
              'Ein Beweis für Ursache und Wirkung ist das nicht. Aber ein guter Hinweis: Nicht nur das Gehalt zählt, sondern auch der Puffer.' ] },
            { typ: 'auswahl', speicher: 'warum', max: 3, titel: 'Wofür willst du dein Geld?', hinweis: 'Such dir bis zu drei aus. Es gibt keine falsche Antwort.',
              optionen: ['Ausziehen und auf eigenen Füßen stehen', 'Reisen und etwas erleben', 'Ruhig schlafen, auch wenn etwas kaputtgeht', 'Eine Ausbildung oder ein Studium schaffen', 'Nein sagen können, zum Beispiel zu einem miesen Job', 'Menschen unterstützen, die mir wichtig sind', 'Mein Hobby oder ein eigenes Projekt', 'Später mehr Zeit für mich'] },
            { typ: 'aufgabe', titel: 'Deine Aufgabe', zeigt: 'warum', absaetze: [
              'Das ist dein Warum. Stell dir einen Moment vor, wie sich das anfühlt, wenn es klappt.',
              'Wenn du magst, erzähl heute einer Person davon. Ab jetzt steht es auf deiner Startseite, und wir kommen im Kurs darauf zurück.' ] }
          ]
        }
      ]
    },
    {
      id: 'm1', nr: 1, titel: 'Kopf & Geld', ziel: 'Erkenne, welche Sätze über Geld dich steuern.',
      einheiten: [
        {
          id: 'm1-e1', titel: 'Geld-Sätze im Kopf', dauer: 5, quellen: ['klontz'],
          bausteine: [
            { typ: 'text', titel: '„Über Geld spricht man nicht.“', absaetze: [
              'Solche Sätze hören viele von klein auf. Andere heißen „Geld verdirbt den Charakter“ oder „Hauptsache, am Monatsende ist noch was da“.',
              'In der Forschung heißen sie Money Scripts: Überzeugungen über Geld, die meistens in der Kindheit entstehen, oft in Familien weitergegeben werden und selten ganz stimmen. Die meisten merken gar nicht, dass sie welche haben.' ] },
            { typ: 'text', titel: 'Vier Muster', liste: [
              ['Geld meiden', 'Geld fühlt sich unangenehm oder irgendwie schlecht an. Also schaut man lieber nicht hin.'],
              ['Geld verklären', 'Mit mehr Geld wären alle Probleme gelöst. Genug ist es aber nie.'],
              ['Geld als Status', 'Was man hat und zeigt, bestimmt, wie viel man wert ist.'],
              ['Geld bewachen', 'Sparen, aufpassen, nicht darüber reden. Ausgeben macht schnell ein schlechtes Gewissen.'] ] },
            { typ: 'text', titel: 'Warum das wichtig ist', absaetze: [
              'In einer Studie aus den USA mit 422 Erwachsenen hingen die ersten drei Muster mit weniger Einkommen und Vermögen zusammen. Wer Geld bewacht, stand im Schnitt besser da. Zu viel Vorsicht kann aber verhindern, dass man sein Geld auch mal genießt.',
              'Die Gruppe war nicht repräsentativ, und ein Zusammenhang ist noch keine Ursache. Es geht also nicht darum, dass ein Muster „falsch“ ist. Wer das eigene Muster kennt, kann aber selbst entscheiden.' ] },
            { typ: 'mythos', titel: 'Welches Muster steckt dahinter?', satz: '„Ich mach die Mail von der Bank lieber erst mal nicht auf.“',
              optionen: ['Geld meiden', 'Geld als Status', 'Geld bewachen'], richtig: 0,
              erklaerung: 'Nicht hinschauen ist typisch fürs Geld meiden. Es beruhigt kurz, aber das Problem in der Mail wird davon nicht kleiner.' },
            { typ: 'mythos', titel: 'Und hier?', satz: '„Ohne die neuen Sneaker brauch ich da gar nicht aufzutauchen.“',
              optionen: ['Geld verklären', 'Geld als Status', 'Geld bewachen'], richtig: 1,
              erklaerung: 'Hier hängt der eigene Wert daran, was man zeigen kann. Gute Sneaker sind völlig okay. Die Frage ist nur, ob du sie willst oder ob du glaubst, sie zu brauchen.' }
          ]
        },
        {
          id: 'm1-e2', titel: 'Mythen-Check', dauer: 5, quellen: ['jugend', 'kaiser', 'puffer', 'gender'],
          bausteine: [
            { typ: 'mythos', titel: 'Stimmt das?', satz: '„Alle anderen haben das mit dem Geld längst verstanden.“', optionen: ['Stimmt', 'Stimmt nicht'], richtig: 1,
              erklaerung: '80 % der 14- bis 24-Jährigen in Deutschland sagen, dass sie in der Schule wenig oder fast nichts über Wirtschaft und Finanzen gelernt haben. Du bist also nicht spät dran, und du musst dich für keine Frage schämen.', quelle: 'jugend' },
            { typ: 'mythos', titel: 'Stimmt das?', satz: '„Entweder man kann mit Geld umgehen oder eben nicht.“', optionen: ['Stimmt', 'Stimmt nicht'], richtig: 1,
              erklaerung: 'Man kann es lernen. Eine Auswertung von 76 Experimenten mit über 160.000 Menschen zeigt: Finanzbildung verbessert im Schnitt das Wissen und auch das, was Menschen danach tun.', quelle: 'kaiser' },
            { typ: 'mythos', titel: 'Stimmt das?', satz: '„Ob Geld zufrieden macht, hängt nur vom Gehalt ab.“', optionen: ['Stimmt', 'Stimmt nicht'], richtig: 1,
              erklaerung: 'Du kennst die Studie schon: Auch das Geld, das sofort verfügbar auf dem Konto liegt, hing mit der Zufriedenheit zusammen, unabhängig vom Einkommen.', quelle: 'puffer' },
            { typ: 'mythos', titel: 'Stimmt das?', satz: '„Männer sind bei Geldfragen einfach sicherer.“', optionen: ['Stimmt', 'Stimmt nicht', 'Kommt drauf an'], richtig: 2,
              erklaerung: 'In vielen Ländern beantworten Frauen Finanzfragen seltener richtig. Sie wählen aber auch öfter „Weiß ich nicht“ und schätzen ihr Wissen niedriger ein. Angeboren ist daran nichts. Wissen und Selbstvertrauen kann man aufbauen, egal welches Geschlecht man hat.', quelle: 'gender' }
          ]
        },
        {
          id: 'm1-e3', titel: 'Selbsttest: deine Geld-Sätze', dauer: 6, quellen: ['klontz'],
          bausteine: [
            { typ: 'selbsttest', titel: 'Wie sehr passt der Satz zu dir?', speicher: 'muster',
              skala: ['Gar nicht', 'Eher nicht', 'Eher schon', 'Total'],
              muster: {
                meiden: { name: 'Geld meiden', text: 'Geldthemen schiebst du eher weg. Das ist menschlich, macht Kleinigkeiten aber manchmal größer, als sie sind.', satz: 'Ich darf hinschauen. Danach weiß ich, woran ich bin.' },
                verklaeren: { name: 'Geld verklären', text: 'Du hoffst eher, dass mit mehr Geld vieles leichter wird. Zum Teil stimmt das. „Genug“ rückt dabei aber gern immer weiter weg.', satz: 'Ich lege fest, was für mich genug ist.' },
                status: { name: 'Geld als Status', text: 'Dir ist eher wichtig, was andere sehen. Das kann motivieren, aber auch teuer werden.', satz: 'Ich kaufe, was mir wichtig ist, nicht was andere beeindruckt.' },
                bewachen: { name: 'Geld bewachen', text: 'Du passt gut auf dein Geld auf. Das ist eine Stärke, solange du dir auch etwas gönnen kannst.', satz: 'Ich darf Geld auch für Schönes ausgeben, wenn es eingeplant ist.' }
              },
              saetze: [
                ['meiden', 'Auf meinen Kontostand schaue ich lieber nicht so genau.'],
                ['status', 'Es ist mir wichtig, dass andere sehen, was ich mir leisten kann.'],
                ['bewachen', 'Wenn ich Geld ausgebe, habe ich oft ein schlechtes Gewissen.'],
                ['verklaeren', 'Mit mehr Geld wären die meisten meiner Probleme weg.'],
                ['bewachen', 'Wie viel Geld ich habe, geht niemanden etwas an.'],
                ['meiden', 'Wenn es um Geld geht, wechsle ich gern das Thema.'],
                ['verklaeren', 'Egal wie viel ich habe, es fühlt sich nie genug an.'],
                ['status', 'Ich vergleiche mich oft mit Leuten, die mehr haben als ich.']
              ],
              fussnote: 'Die Sätze haben wir selbst formuliert, angelehnt an die vier Muster aus der Forschung. Das ist eine Anregung zum Nachdenken und kein geprüfter psychologischer Test.' },
            { typ: 'aufgabe', titel: 'Deine Aufgabe', zeigt: 'mustersatz', absaetze: [
              'Achte in den nächsten Tagen darauf, wann dir einer deiner Geld-Sätze durch den Kopf geht. Sag dir dann den neuen Satz.',
              'In Modul 2 schauen wir, wofür du dein Geld wirklich ausgeben willst.' ] }
          ]
        }
      ]
    }
  ],

  spaeter: [[2, 'Ausgeben mit Absicht'], [3, 'Dein Finanzfahrplan'], [4, 'Schulden & Ratenkauf'], [5, 'Investieren'], [6, 'Verdienen & Verhandeln'], [7, 'Dranbleiben']]
};
