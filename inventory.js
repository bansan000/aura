// Sample catalogue. Prices in USD, odometers in miles.
const vehicles = [
  [19,"Porsche","911 GT3",2018,15820,500,189900,"Manual"],
  [13,"Ferrari","LaFerrari",2015,2100,949,3895000,"Automatic","Hybrid","By request"],
  [11,"McLaren","720S",2020,8300,710,239500],
  [5,"Lamborghini","Huracán LP 610-4",2017,11500,602,213000],
  [2,"Mercedes-AMG","GT S",2019,19200,515,98900],
  [1,"BMW","M5 Competition",2021,24700,617,82900],
  [3,"Audi","A7 Premium Plus",2021,26400,335,46900],
  [4,"Bugatti","Chiron",2019,3250,1479,3295000,"Automatic","Gasoline","By request"],
  [12,"Tesla","Model 3 Performance",2023,13400,450,36900,"Automatic","Electric"],
  [7,"Chevrolet","Camaro SS",2020,18100,455,39600,"Manual"],
  [16,"Ford","Mustang GT",2019,29600,460,34800,"Manual","Gasoline","Reserved"],
  [21,"Land Rover","Range Rover Sport",2017,42200,340,31500]
].map(([id,brand,model,year,miles,hp,price,gear="Automatic",fuel="Gasoline",status="Available"]) =>
  ({id,brand,model,year,miles,hp,price,gear,fuel,status,name:brand+" "+model,src:"assets/"+id+".jpg"}));
