/**
 * @1900-2100区间内的公历、农历互转
 * @charset UTF-8
 * @公历转农历：calendar.solar2lunar(1987,11,01); //[you can ignore params of prefix 0]
 */
const calendar = {

  /**
   * 农历1900-2100的润大小信息表
   * @Array Of Property
   * @return Hex
   * 说明：本表为经典 calendar.js 数据，并按香港天文台《公历与农历日期对照表》
   * 修正了 1933、1996、2060 三年的大小月数据（原表把相邻两个月的大小写反，
   * 年总天数不变，但会造成部分月份的日期错位）：
   *   1933: 0x06e95 -> 0x16a95（闰五月30天、六月29天）
   *   1996: 0x055c0 -> 0x05ac0（五月30/六月29、七月30/八月29）
   *   2060: 0x0a2e0 -> 0x092e0（三月29/四月30）
   */
  lunarInfo:[0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,//1900-1909
    0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,//1910-1919
    0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,//1920-1929
    0x06566,0x0d4a0,0x0ea50,0x16a95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,//1930-1939
    0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,//1940-1949
    0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,//1950-1959
    0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,//1960-1969
    0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,//1970-1979
    0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,//1980-1989
    0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x05ac0,0x0ab60,0x096d5,0x092e0,//1990-1999
    0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,//2000-2009
    0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,//2010-2019
    0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,//2020-2029
    0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,//2030-2039
    0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,//2040-2049
    /**Add By JJonline@JJonline.Cn**/
    0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50, 0x06b20,0x1a6c4,0x0aae0,//2050-2059
    0x092e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,//2060-2069
    0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,//2070-2079
    0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,//2080-2089
    0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,//2090-2099
    0x0d520],//2100

  /**
   * 公历每个月份的天数普通表
   * @Array Of Property
   * @return Number
   */
  solarMonth:[31,28,31,30,31,30,31,31,30,31,30,31],

  /**
   * 数字转中文速查表
   * @Array Of Property
   * @trans ['日','一','二','三','四','五','六','七','八','九','十']
   * @return Cn string
   */
  nStr1:["\u65e5","\u4e00","\u4e8c","\u4e09","\u56db","\u4e94","\u516d","\u4e03","\u516b","\u4e5d","\u5341"],

  /**
   * 日期转农历称呼速查表
   * @Array Of Property
   * @trans ['初','十','廿','卅']
   * @return Cn string
   */
  nStr2:["\u521d","\u5341","\u5eff","\u5345"],

  /**
   * 月份转农历称呼速查表
   * @Array Of Property
   * @trans ['正','一','二','三','四','五','六','七','八','九','十','冬','腊']
   * @return Cn string
   */
  nStr3:["\u6b63","\u4e8c","\u4e09","\u56db","\u4e94","\u516d","\u4e03","\u516b","\u4e5d","\u5341","\u51ac","\u814a"],

  /**
   * 返回农历y年闰月是哪个月；若y年没有闰月 则返回0
   * @param lunar Year
   * @return Number (0-12)
   * @eg:var leapMonth = calendar.leapMonth(1987) ;//leapMonth=6
   */
  leapMonth:function(y) { //闰字编码 \u95f0
    return(calendar.lunarInfo[y-1900] & 0xf);
  },

  /**
   * 返回农历y年闰月的天数 若该年没有闰月则返回0
   * @param lunar Year
   * @return Number (0、29、30)
   * @eg:var leapMonthDay = calendar.leapDays(1987) ;//leapMonthDay=29
   */
  leapDays:function(y) {
    if(calendar.leapMonth(y))  {
      return((calendar.lunarInfo[y-1900] & 0x10000)? 30: 29);
    }
    return(0);
  },

  /**
   * 返回农历y年m月（非闰月）的总天数，计算m为闰月时的天数请使用leapDays方法
   * @param lunar Year
   * @return Number (-1、29、30)
   * @eg:var MonthDay = calendar.monthDays(1987,9) ;//MonthDay=29
   */
  monthDays:function(y,m) {
    if(m>12 || m<1) {return -1}//月份参数从1至12，参数错误返回-1
    return( (calendar.lunarInfo[y-1900] & (0x10000>>m))? 30: 29 );
  },

  /**
   * 返回公历(!)y年m月的天数
   * @param solar Year
   * @return Number (-1、28、29、30、31)
   * @eg:var solarMonthDay = calendar.leapDays(1987) ;//solarMonthDay=30
   */
  solarDays:function(y,m) {
    if(m>12 || m<1) {return -1} //若参数错误 返回-1
    var ms = m-1;
    if(ms==1) { //2月份的闰平规律测算后确认返回28或29
      return(((y%4 == 0) && (y%100 != 0) || (y%400 == 0))? 29: 28);
    }else {
      return(calendar.solarMonth[ms]);
    }
  },

  /**
   * 传入农历数字月份返回汉语通俗表示法
   * @param lunar month
   * @return Cn string
   * @eg:var cnMonth = calendar.toChinaMonth(12) ;//cnMonth='腊月'
   */
  toChinaMonth:function(m) { // 月 => \u6708
    if(m>12 || m<1) {return -1} //若参数错误 返回-1
    var s = calendar.nStr3[m-1];
    s+= "\u6708";//加上月字
    return s;
  },
  
  /**
   * 传入农历日期数字返回汉字表示法
   * @param lunar day
   * @return Cn string
   * @eg:var cnDay = calendar.toChinaDay(21) ;//cnMonth='廿一'
   */
  toChinaDay:function(d){ //日 => \u65e5
    var s;
    switch (d) {
      case 10:
        s = '\u521d\u5341';
		break;
      case 20:
        s = '\u4e8c\u5341';
        break;
      case 30:
        s = '\u4e09\u5341';
        break;
      default :
        s = calendar.nStr2[Math.floor(d/10)];
        s += calendar.nStr1[d%10];
    }
    return(s);
  },

  /**
   * 农历数据支持的最小公历日期（即农历1900年正月初一）
   * @Object Of Property
   * @eg:var min = calendar.SOLAR_MIN ;//min={year:1900,month:1,day:31}
   */
  SOLAR_MIN: { year: 1900, month: 1, day: 31 },

  /**
   * 农历数据支持的最大公历日期
   * @Object Of Property
   */
  SOLAR_MAX: { year: 2100, month: 12, day: 31 },

  /**
   * 农历数据支持的最小年份
   * @Number
   */
  LUNAR_MIN_YEAR: 1900,

  /**
   * 农历数据支持的最大年份
   * @Number
   */
  LUNAR_MAX_YEAR: 2100,

  /**
   * 返回农历y年的总天数（含闰月）
   * @param lunar Year
   * @return Number（年份超出1900-2100时返回0）
   * @eg:var totalDays = calendar.lunarYearDays(2023) ;//totalDays=384
   */
  lunarYearDays:function(y) {
    if(!isLunarYear(y)) { return 0 }
    var sum = 348; //12个农历月先按每月29天计，共348天
    for(var i = 0x8000; i > 0x8; i >>= 1) { //逐位判断12个月是否为大月
      sum += (calendar.lunarInfo[y-1900] & i) ? 1 : 0;
    }
    return sum + calendar.leapDays(y);
  },

  /**
   * 返回农历y年各月列表，按一年中实际顺序排列（闰月紧跟同月之后）
   * @param lunar Year
   * @return Array Of { month:1..12, leap:Boolean, days:29|30 }（年份越界返回空数组）
   * @eg:var months = calendar.lunarMonths(2023) ;//2023年闰二月，列表中有两条month=2
   */
  lunarMonths:function(y) {
    if(!isLunarYear(y)) { return [] }
    var list = [];
    var leap = calendar.leapMonth(y);
    for(var m = 1; m <= 12; m++) {
      list.push({ month: m, leap: false, days: calendar.monthDays(y, m) });
      if(leap === m) {
        list.push({ month: m, leap: true, days: calendar.leapDays(y) });
      }
    }
    return list;
  },

  /**
   * 返回农历y年m月的天数（isLeap为true时取闰月）
   * @param lunar Year
   * @param lunar Month
   * @param Boolean 是否闰月（可选，默认false）
   * @return Number (0、29、30)（该月不存在时返回0）
   * @eg:var days = calendar.lunarMonthDays(2023,2,true) ;//days=29
   */
  lunarMonthDays:function(y, m, isLeap) {
    if(!isLunarYear(y)) { return 0 }
    if(!isInteger(m) || m < 1 || m > 12) { return 0 }
    if(isLeap) {
      return (calendar.leapMonth(y) === m) ? calendar.leapDays(y) : 0; //该年没有这个闰月
    }
    return calendar.monthDays(y, m);
  },

  /**
   * 返回公历(!)y年m月的天数
   * @param solar Year
   * @param solar Month
   * @return Number (0、28、29、30、31)（参数非法返回0）
   * @eg:var days = calendar.solarMonthDays(2024,2) ;//days=29
   */
  solarMonthDays:function(y, m) {
    if(!isInteger(y) || y < 1) { return 0 }
    if(!isInteger(m) || m < 1 || m > 12) { return 0 }
    return calendar.solarDays(y, m);
  },

  /**
   * 公历转农历
   * @param solar Year
   * @param solar Month
   * @param solar Day
   * @return Object Of { solarYear, solarMonth, solarDay, lunarYear, lunarMonth, lunarDay, isLeap, weekday, lunarText }
   *         weekday：0=周日..6=周六；日期非法或超出1900-01-31~2100-12-31范围返回null
   * @eg:var obj = calendar.solar2lunar(2024,2,10) ;//obj.lunarText='二〇二四年正月初一'
   */
  solar2lunar:function(y, m, d) {
    if(!calendar.isValidSolarDate(y, m, d)) { return null }
    var offset = calendar.toSolarDayNumber(y, m, d);
    if(offset === null) { return null } //超出农历数据支持的公历范围
    var lunarYear = 0;
    for(var i = calendar.LUNAR_MIN_YEAR; i <= calendar.LUNAR_MAX_YEAR; i++) {
      var yearDays = calendar.lunarYearDays(i);
      if(offset < yearDays) {
        lunarYear = i;
        break;
      }
      offset -= yearDays;
    }
    if(lunarYear === 0) { return null }
    var months = calendar.lunarMonths(lunarYear);
    var lunarMonth = 1;
    var lunarDay = 1;
    var isLeap = false;
    for(var j = 0; j < months.length; j++) {
      if(offset < months[j].days) {
        lunarMonth = months[j].month;
        lunarDay = offset + 1;
        isLeap = months[j].leap;
        break;
      }
      offset -= months[j].days;
    }
    var weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); //Date.UTC避免本机时区影响
    var lunarText = calendar.toChinaYear(lunarYear) + '年' + (isLeap ? '闰' : '')
      + calendar.toChinaMonth(lunarMonth) + calendar.toChinaDay(lunarDay);
    return {
      solarYear: y,
      solarMonth: m,
      solarDay: d,
      lunarYear: lunarYear,
      lunarMonth: lunarMonth,
      lunarDay: lunarDay,
      isLeap: isLeap,
      weekday: weekday,
      lunarText: lunarText
    };
  },

  /**
   * 农历转公历
   * @param lunar Year
   * @param lunar Month
   * @param lunar Day
   * @param Boolean 是否闰月（可选，默认false）
   * @return Object Of { solarYear, solarMonth, solarDay, weekday, lunarYear, lunarMonth, lunarDay, isLeap }
   *         参数非法或该农历月日不存在返回null（农历2100年末落到2101年初公历属正常）
   * @eg:var obj = calendar.lunar2solar(2024,1,1) ;//obj.solarYear=2024,obj.solarMonth=2,obj.solarDay=10
   */
  lunar2solar:function(y, m, d, isLeap) {
    isLeap = isLeap ? true : false;
    if(!calendar.isValidLunarDate(y, m, d, isLeap)) { return null }
    var offset = 0;
    for(var i = calendar.LUNAR_MIN_YEAR; i < y; i++) {
      offset += calendar.lunarYearDays(i);
    }
    var months = calendar.lunarMonths(y);
    var found = false;
    for(var j = 0; j < months.length; j++) {
      if(months[j].month === m && months[j].leap === isLeap) {
        found = true;
        break;
      }
      offset += months[j].days;
    }
    if(!found) { return null }
    offset += d - 1;
    var solar = calendar.fromSolarDayNumber(offset);
    if(!solar) { return null }
    var weekday = new Date(Date.UTC(solar.year, solar.month - 1, solar.day)).getUTCDay();
    return {
      solarYear: solar.year,
      solarMonth: solar.month,
      solarDay: solar.day,
      weekday: weekday,
      lunarYear: y,
      lunarMonth: m,
      lunarDay: d,
      isLeap: isLeap
    };
  },

  /**
   * 解析日期，支持字符串、时间戳(Number)与Date对象
   * @param String | Number | Date
   * @return Object Of { calendar, hasDate, hasTime, year, month, day, hour, minute, second, isLeap }（非法返回null）
   *         calendar：'solar' | 'lunar'；hasDate=false时year/month/day为null；
   *         hasTime=false时hour/minute/second为0；Number按毫秒时间戳处理，绝对值小于1e11按秒级时间戳处理；
   *         Date取本地时间（Date/Number本身带时间，hasTime恒为true）
   * @eg:var obj = calendar.parseDate('农历 1979-06-09 09:17 (闰月)') ;//obj.isLeap=true
   */
  parseDate:function(value) {
    if(value === null || value === undefined) { return null }
    if(value instanceof Date) {
      if(isNaN(value.getTime())) { return null }
      var dateParts = {
        calendar: 'solar',
        hasDate: true,
        hasTime: true,
        year: value.getFullYear(),
        month: value.getMonth() + 1,
        day: value.getDate(),
        hour: value.getHours(),
        minute: value.getMinutes(),
        second: value.getSeconds(),
        isLeap: false
      };
      return calendar.isValidSolarDate(dateParts.year, dateParts.month, dateParts.day) ? dateParts : null;
    }
    if(typeof value === 'number') {
      if(!isFinite(value)) { return null }
      var timestamp = Math.abs(value) < 1e11 ? value * 1000 : value; //绝对值小于1e11视为秒级时间戳
      var date = new Date(timestamp);
      if(isNaN(date.getTime())) { return null }
      var numberParts = {
        calendar: 'solar',
        hasDate: true,
        hasTime: true,
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        hour: date.getHours(),
        minute: date.getMinutes(),
        second: date.getSeconds(),
        isLeap: false
      };
      return calendar.isValidSolarDate(numberParts.year, numberParts.month, numberParts.day) ? numberParts : null;
    }
    if(typeof value === 'string') {
      return parseDateString(value);
    }
    return null;
  },

  /**
   * 按指定规则格式化日期，组件v-model输出格式
   * @param Object Of { calendar:'solar'|'lunar', year, month, day, hour, minute, second, isLeap }
   * @param Object Of { type:'datetime'|'date'|'time', precision:'minute'|'second' }（缺省datetime/minute）
   * @return String 公历月日不补零、农历月日补零、时分秒始终补零；type=time不带历法与闰月后缀；
   *         只有农历闰月才追加" (闰月)"；参数非法返回空字符串
   * @eg:var str = calendar.formatDate({calendar:'solar',year:1995,month:5,day:16,hour:10,minute:30}) ;//'公历 1995-5-16 10:30'
   */
  formatDate:function(parts, options) {
    if(!parts || typeof parts !== 'object') { return '' }
    var opt = options || {};
    var type = (opt.type === 'date' || opt.type === 'time') ? opt.type : 'datetime';
    var precision = (opt.precision === 'second') ? 'second' : 'minute';
    var isLunar = (parts.calendar === 'lunar');
    var hour = readNumber(parts.hour, 23);
    var minute = readNumber(parts.minute, 59);
    var second = readNumber(parts.second, 59);
    if(hour === null || minute === null || second === null) { return '' }
    var timeText = pad2(hour) + ':' + pad2(minute);
    if(precision === 'second') { timeText += ':' + pad2(second) }
    if(type === 'time') { return timeText } //time类型不带历法与闰月后缀
    if(!isInteger(parts.year) || !isInteger(parts.month) || !isInteger(parts.day)) { return '' }
    var text;
    if(isLunar) {
      text = '农历 ' + parts.year + '-' + pad2(parts.month) + '-' + pad2(parts.day); //农历月日补零
    }else {
      text = '公历 ' + parts.year + '-' + parts.month + '-' + parts.day; //公历月日不补零
    }
    if(type === 'datetime') {
      text += ' ' + timeText;
    }
    if(isLunar && parts.isLeap) {
      text += ' (闰月)'; //只有闰月才追加
    }
    return text;
  },

  /**
   * 公历日期距1900-01-31的天数（0起，UTC计算，不受本机时区影响）
   * @param solar Year
   * @param solar Month
   * @param solar Day
   * @return Number（非法或超出1900-01-31~2100-12-31返回null）
   * @eg:var n = calendar.toSolarDayNumber(1900,1,31) ;//n=0
   */
  toSolarDayNumber:function(y, m, d) {
    if(!calendar.isValidSolarDate(y, m, d)) { return null }
    if(y < calendar.SOLAR_MIN.year || y > calendar.SOLAR_MAX.year) { return null }
    var ms = Date.UTC(y, m - 1, d);
    var minMs = Date.UTC(calendar.SOLAR_MIN.year, calendar.SOLAR_MIN.month - 1, calendar.SOLAR_MIN.day);
    var maxMs = Date.UTC(calendar.SOLAR_MAX.year, calendar.SOLAR_MAX.month - 1, calendar.SOLAR_MAX.day);
    if(ms < minMs || ms > maxMs) { return null }
    return Math.round((ms - minMs) / 86400000);
  },

  /**
   * 距1900-01-31的天数转公历日期（与toSolarDayNumber互逆）
   * @param Number 天数（0起）
   * @return Object Of { year, month, day }（非法返回null）
   * @eg:var obj = calendar.fromSolarDayNumber(0) ;//obj={year:1900,month:1,day:31}
   */
  fromSolarDayNumber:function(n) {
    if(!isInteger(n)) { return null }
    var minMs = Date.UTC(calendar.SOLAR_MIN.year, calendar.SOLAR_MIN.month - 1, calendar.SOLAR_MIN.day);
    var maxMs = Date.UTC(calendar.SOLAR_MAX.year + 1, 11, 31); //上界放宽到2101年末，容纳农历2100年尾部
    var ms = minMs + n * 86400000;
    if(ms < minMs || ms > maxMs) { return null }
    var date = new Date(ms);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  },

  /**
   * 判断公历日期是否合法
   * @param solar Year
   * @param solar Month
   * @param solar Day
   * @return Boolean
   * @eg:var flag = calendar.isValidSolarDate(2024,2,29) ;//flag=true
   */
  isValidSolarDate:function(y, m, d) {
    if(!isInteger(y) || y < 1) { return false }
    if(!isInteger(m) || m < 1 || m > 12) { return false }
    if(!isInteger(d) || d < 1) { return false }
    return d <= calendar.solarMonthDays(y, m);
  },

  /**
   * 判断农历日期是否合法（年份需在1900-2100内，闰月必须是该年真实存在的闰月）
   * @param lunar Year
   * @param lunar Month
   * @param lunar Day
   * @param Boolean 是否闰月（可选，默认false）
   * @return Boolean
   * @eg:var flag = calendar.isValidLunarDate(2023,2,1,true) ;//flag=true
   */
  isValidLunarDate:function(y, m, d, isLeap) {
    if(!isLunarYear(y)) { return false }
    if(!isInteger(m) || m < 1 || m > 12) { return false }
    if(!isInteger(d) || d < 1) { return false }
    var days = calendar.lunarMonthDays(y, m, isLeap ? true : false);
    if(days === 0) { return false }
    return d <= days;
  },

  /**
   * 农历年份转汉字表示
   * @param lunar Year
   * @return Cn string（非整数或负数返回空字符串）
   * @eg:var cnYear = calendar.toChinaYear(1979) ;//cnYear='一九七九'
   */
  toChinaYear:function(y) {
    if(!isInteger(y) || y < 0) { return '' }
    var digits = ['〇','一','二','三','四','五','六','七','八','九'];
    var text = '' + y;
    var s = '';
    for(var i = 0; i < text.length; i++) {
      s += digits[parseInt(text.charAt(i), 10)];
    }
    return s;
  },
}

/**
 * 判断是否为整数
 * @param Number
 * @return Boolean
 */
function isInteger(n) {
  return typeof n === 'number' && isFinite(n) && Math.floor(n) === n;
}

/**
 * 判断农历年份是否在数据表支持范围内
 * @param lunar Year
 * @return Boolean
 */
function isLunarYear(y) {
  return isInteger(y) && y >= 1900 && y <= 2100;
}

/**
 * 数字补零到两位
 * @param Number
 * @return String
 */
function pad2(n) {
  return (n < 10 ? '0' : '') + n;
}

/**
 * 读取时间数值，缺省按0处理
 * @param Number | String
 * @param Number 最大值
 * @return Number（非法返回null）
 */
function readNumber(value, max) {
  if(value === undefined || value === null || value === '') { return 0 }
  var n = Number(value);
  if(!isFinite(n) || Math.floor(n) !== n || n < 0 || n > max) { return null }
  return n;
}

/**
 * 解析时间字符串
 * @param String（如 '10:30'、'10:30:15'、'10时30分'、'10时30分15秒'）
 * @return Object Of { hour, minute, second }（非法返回null）
 */
function parseTimeString(text) {
  var str = text.replace(/^[\s\u3000]+|[\s\u3000]+$/g, '');
  if(!str) { return null }
  var match = str.match(/^(\d{1,2})\s*:\s*(\d{1,2})(?:\s*:\s*(\d{1,2}))?$/);
  if(!match) { //中文时间：10时30分15秒
    match = str.match(/^(\d{1,2})\s*[时点點]\s*(?:(\d{1,2})\s*分?)?\s*(?:(\d{1,2})\s*秒)?$/);
  }
  if(!match) { return null }
  var hour = parseInt(match[1], 10);
  var minute = match[2] ? parseInt(match[2], 10) : 0;
  var second = match[3] ? parseInt(match[3], 10) : 0;
  if(hour > 23 || minute > 59 || second > 59) { return null }
  return { hour: hour, minute: minute, second: second };
}

/**
 * 解析日期字符串（含可选历法前缀、可选闰月标记、可选时间）
 * @param String
 * @return Object（非法返回null）
 */
function parseDateString(text) {
  var str = text.replace(/^[\s\u3000]+|[\s\u3000]+$/g, '');
  if(!str) { return null }
  var result = {
    calendar: 'solar',
    hasDate: false,
    hasTime: false,
    year: null,
    month: null,
    day: null,
    hour: 0,
    minute: 0,
    second: 0,
    isLeap: false
  };
  //历法前缀：公历/阳历 => 公历；农历/阴历 => 农历；缺省按公历
  var prefix = str.match(/^(公历|阳历|农历|阴历)\s*/);
  if(prefix) {
    result.calendar = (prefix[1] === '农历' || prefix[1] === '阴历') ? 'lunar' : 'solar';
    str = str.slice(prefix[0].length);
  }
  //末尾闰月标记，允许带中英文括号，如 '闰月'、'(闰月)'、'（闰月）'
  var leapMark = str.match(/[（(【\[]?\s*闰月\s*[）)】\]]?\s*$/);
  if(leapMark) {
    result.isLeap = true;
    str = str.slice(0, leapMark.index);
  }
  str = str.replace(/^[\s\u3000]+|[\s\u3000]+$/g, '');
  if(!str) { return null }
  //日期部分：1995-5-16 / 1995/5/16 / 1995年5月16日
  var dateMatch = str.match(/^(\d{1,4})\s*[-\/]\s*(\d{1,2})\s*[-\/]\s*(\d{1,2})/);
  if(!dateMatch) {
    dateMatch = str.match(/^(\d{1,4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/);
  }
  var rest = str;
  if(dateMatch) {
    result.hasDate = true;
    result.year = parseInt(dateMatch[1], 10);
    result.month = parseInt(dateMatch[2], 10);
    result.day = parseInt(dateMatch[3], 10);
    rest = str.slice(dateMatch[0].length);
  }
  //时间部分：允许日期与时间之间以空格或T分隔
  rest = rest.replace(/^[\s\u3000]+|[\s\u3000]+$/g, '').replace(/^T/i, '').replace(/^[\s\u3000]+/, '');
  if(rest) {
    var time = parseTimeString(rest);
    if(!time) { return null }
    result.hasTime = true;
    result.hour = time.hour;
    result.minute = time.minute;
    result.second = time.second;
  }
  if(!result.hasDate && !result.hasTime) { return null }
  if(result.calendar !== 'lunar') {
    result.isLeap = false; //公历恒为非闰月
  }else if(result.isLeap && !result.hasDate) {
    return null; //只有时间却标记闰月无意义
  }
  //日期合法性校验
  if(result.hasDate) {
    if(result.calendar === 'lunar') {
      if(!calendar.isValidLunarDate(result.year, result.month, result.day, result.isLeap)) { return null }
    }else if(!calendar.isValidSolarDate(result.year, result.month, result.day)) {
      return null;
    }
  }
  return result;
}

export default calendar