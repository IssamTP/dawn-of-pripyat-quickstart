# Verifica della versione Foundry

Prima di ogni commit o amend, verifica la versione Foundry per il canale interessato e confrontala con quella già distribuita. Se la modifica deve essere installabile o provabile tramite manifest, incrementa la versione e includi nello stesso commit il manifest e il nuovo pacchetto. Verifica che il manifest nello ZIP coincida con quello distribuito e che il suo URL di download punti allo ZIP della stessa versione.

Per `develop`, usa `channel/system.json` e genera il pacchetto con `scripts/build-develop.py`. Per `master`, usa `system.json` e verifica la coerenza con il tag e il pacchetto della release quando la pubblichi.
