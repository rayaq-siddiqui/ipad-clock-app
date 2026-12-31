// A made-up answer in the shape rayaq.ca sends.
const skies=[['snow','Light snow',80],['snow','Snow',60],['cloud','Overcast',5],['partly-day','Partly cloudy',0],['clear-night','Clear sky',0],['fog','Fog',20],['rain','Rain',90]];
module.exports=({temp=4,icon='snow',sky='Light snow',age=720}={})=>({
  now:{temp,feels:temp-5,icon,sky,high:temp+2,low:temp-6}, age,
  hours:Array.from({length:24},(_,i)=>{const h=(10+i)%24,s=skies[Math.floor(i/3)%5];return {label:i?`${h%12||12} ${h<12?'am':'pm'}`:'Now',temp:temp-Math.round(i/5),icon:i?s[0]:icon,sky:s[1],chance:s[2]};}),
  days:['Today','Thu','Fri','Sat','Sun','Mon','Tue'].map((name,i)=>({name,icon:i?skies[i][0].replace('night','day'):icon,sky:skies[i][1],chance:skies[i][2],high:temp+2-i,low:temp-6-i,from:(6-i)*7,to:i*7,now:i?null:temp,...(i?{}:{now_at:80})})),
  today:{wind:18,wind_from:'NW',humidity:82,rain:4,rain_kind:'Snow',sunrise:'7:52 am',sunset:'4:54 pm'}
});
