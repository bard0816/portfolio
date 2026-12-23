export const sources = {
 tsmc:{name:"TSMC — Fab locations",url:"https://www.tsmc.com/english/aboutTSMC/TSMC_Fabs",scope:"Company fab location listing; no current operating-status or capacity inference."},
 intel:{name:"Intel — Manufacturing locations",url:"https://www.intel.com/content/www/us/en/support/articles/000089875/programs/intel-corporation.html",scope:"Company support article listing fabrication and assembly/test locations; historical listing, not real-time."},
 gf:{name:"GlobalFoundries — At a glance (January 2026)",url:"https://gf.com/wp-content/uploads/2025/12/GF-At-A-Glance-Jan2026.pdf#page=2",scope:"Corporate manufacturing footprint listing."},
 umc:{name:"UMC — Fab information (Japanese)",url:"https://www.umc.com/ja-JP/Html/fab_information",scope:"Corporate fab footprint overview."},
 micron:{name:"Micron — Corporate profile",url:"https://www.micron.com/about/company/corporate-profile",scope:"Corporate manufacturing locations; specific process stage is not inferred."}
};
export const stages={fab:"Wafer fabrication",assembly:"Assembly and test",unknown:"Manufacturing (stage unspecified)"};
const records=[];
function add(company,source,stage,rows){
 for(const [city,country,lat,lon,precision="city"] of rows){
  records.push({id:source+"-"+city.toLowerCase().replace(/[^a-z0-9]+/g,"-"),company,city,country,lat,lon,precision,stage,source,checked:"2026-12-22"});
 }
}
add("TSMC","tsmc","fab",[
 ["Hsinchu","Taiwan",24.8,121.0],["Tainan","Taiwan",23.0,120.2],["Taichung","Taiwan",24.1,120.7],["Kaohsiung","Taiwan",22.6,120.3],["Phoenix","United States",33.4,-112.1],["Kikuyo, Kumamoto","Japan",32.9,130.8],["Shanghai","China",31.2,121.5],["Nanjing","China",32.1,118.8],["Camas, Washington","United States",45.6,-122.4]
]);
add("Intel","intel","fab",[
 ["Chandler","United States",33.3,-111.8],["Hillsboro","United States",45.5,-123.0],["Leixlip","Ireland",53.4,-6.5],["Jerusalem","Israel",31.8,35.2],["Kiryat Gat","Israel",31.6,34.8]
]);
add("Intel","intel","assembly",[
 ["Shanghai","China",31.2,121.5],["Chengdu","China",30.7,104.1],["San José","Costa Rica",9.9,-84.1],["Kulim","Malaysia",5.4,100.6],["Penang","Malaysia",5.4,100.3,"region"],["Ho Chi Minh City","Vietnam",10.8,106.7]
]);
add("GlobalFoundries","gf","fab",[["Malta, New York","United States",42.9,-73.8],["Burlington, Vermont","United States",44.5,-73.2],["Dresden","Germany",51.1,13.7],["Singapore","Singapore",1.3,103.8]]);
add("UMC","umc","fab",[["Tainan","Taiwan",23.0,120.2],["Singapore","Singapore",1.3,103.8],["Xiamen","China",24.5,118.1],["Kuwana, Mie","Japan",35.1,136.7],["Hsinchu","Taiwan",24.8,121.0],["Suzhou","China",31.3,120.6]]);
add("Micron","micron","unknown",[
 ["Boise","United States",43.6,-116.2],["Gujarat","India",22.7,71.6,"region"],["Hiroshima","Japan",34.4,132.5,"region"],["Manassas","United States",38.8,-77.5],["Muar","Malaysia",2.0,102.6],["Penang","Malaysia",5.4,100.3,"region"],["Singapore","Singapore",1.3,103.8],["Taichung","Taiwan",24.1,120.7],["Tainan","Taiwan",23.0,120.2],["Taoyuan","Taiwan",25.0,121.3],["Xi'an","China",34.3,108.9]
]);
export const catalog=Object.freeze(records.map(Object.freeze));
