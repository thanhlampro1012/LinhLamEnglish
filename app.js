import { TOPIC_BANK, ICONS } from './vocab-bank.js';
import {
  DAY, INTERVALS, REVIEW_GAPS, LEVELS, CLAUDE_DEFAULT, AI_MODELS, AI_DOMAINS,
  FIRESTORE_WARN_BYTES, FIRESTORE_MAX_BYTES, POS_LABEL, POS_MAP, POS_NORM, STATE_META,
  esc, escJs, escRe, uid, safeHttpUrl, isAllowedDictUrl, validateFbConfig, cleanKey, safeName, mdLite, migrateAiModel,
  shuffle, normEn, normVi, lev, sim, famOf, normPos, splitTermCell, parseSenses, plainDef, syllables,
  inflections, formsRe, highlightTerm, blankTerm, cambridgeUrl, oxfordUrl, fixUS, isFormula, jsonRepair,
  fixUrl, parseDictApi, parseGoogle, defFromLookup, enFromLookup, posFromLookup,
  statusToSrs, normalizeCard, cardState, isDue, strength, gradeCard,
  packProgress, unpackProgress, mergeP, mergeCardLists, mergeCounters, mergeSnaps,
  estimateDocBytes, checkFirestoreBudget, pruneSnapshotHistory,
  pad2, dayKey, parseDay, addDays, WD, fmtDay, vnToday, isValidDayKey, mondayOfWeek,
  resolveLessonCycle, buildRollingSchedule, computeCycleReviews,
  scorePron, diffChars, PHONEME_TIPS, extractWeakPhonemes, mergePhonemeStats, topWeakPhonemes, cardsMatchingPhoneme,
  shadowingTips, evaluateTask2Sentence,
  rdNorm, ieltsBand, stripLetter, stripSeq, rdCheckAnswer, rdLemmas
} from './core-utils.js';

/* =====================================================================
 * BỘ TỪ VỰNG CÓ SẴN A1 → C2 (theo chủ đề + gia đình từ + từ đa phát âm)
 * IPA theo quy ước từ điển Cambridge (dấu chấm = ranh giới âm tiết,
 * ˈ = trọng âm chính, ˌ = trọng âm phụ). Nghĩa ghi theo dạng [từ loại] nghĩa.
 * ===================================================================== */
const W=(term,pos,uk,us,vi,ex,fam,variants)=>({term,pos,ipaUK:uk,ipaUS:us||uk,definition:vi,note:ex||'',family:famOf(fam),variants:variants||[]});
const V=(label,uk,us,say)=>({label,uk,us:us||uk,say:say||''});

const PRESET_LEVELS=[
{code:"A1",name:"Khởi đầu",desc:"Từ vựng sinh hoạt cơ bản nhất",sets:[
 {key:"a1-people",type:"topic",icon:"fa-people-roof",title:"Gia đình & Con người",desc:"Các thành viên trong gia đình và mô tả người.",words:[
  W("mother","n","/ˈmʌð.ər/","/ˈmʌð.ɚ/","[n] mẹ","My mother cooks dinner every evening."),
  W("father","n","/ˈfɑː.ðər/","/ˈfɑː.ðɚ/","[n] bố, cha","My father works in a bank."),
  W("brother","n","/ˈbrʌð.ər/","/ˈbrʌð.ɚ/","[n] anh trai, em trai","I have one older brother."),
  W("sister","n","/ˈsɪs.tər/","/ˈsɪs.tɚ/","[n] chị gái, em gái","Her sister is a nurse."),
  W("daughter","n","/ˈdɔː.tər/","/ˈdɑː.t̬ɚ/","[n] con gái","They have a daughter and two sons."),
  W("husband","n","/ˈhʌz.bənd/","","[n] chồng","Her husband is a teacher."),
  W("friend","n","/frend/","","[n] bạn, bạn bè","Linh is my best friend.","n=friend;adj=friendly"),
  W("neighbour","n","/ˈneɪ.bər/","/ˈneɪ.bɚ/","[n] hàng xóm","Our neighbour has a big dog."),
  W("young","adj","/jʌŋ/","","[adj] trẻ, non trẻ","My grandmother still feels young."),
  W("old","adj","/əʊld/","/oʊld/","[adj] già; cũ","This is a very old house.")
 ]},
 {key:"a1-food",type:"topic",icon:"fa-bowl-rice",title:"Đồ ăn & Đồ uống",desc:"Bữa ăn, món ăn và cảm giác khi ăn uống.",words:[
  W("breakfast","n","/ˈbrek.fəst/","","[n] bữa sáng","I usually have breakfast at seven."),
  W("rice","n","/raɪs/","","[n] cơm, gạo, lúa","Vietnamese people eat rice every day."),
  W("water","n, v","/ˈwɔː.tər/","/ˈwɑː.t̬ɚ/","[n] nước; [v] tưới nước","Can I have a glass of water, please?"),
  W("fruit","n","/fruːt/","","[n] trái cây, hoa quả","Mangoes are my favourite fruit."),
  W("vegetable","n","/ˈvedʒ.tə.bəl/","","[n] rau, rau củ","Eat more vegetables to stay healthy."),
  W("hungry","adj","/ˈhʌŋ.ɡri/","","[adj] đói","I'm hungry. Let's eat!","n=hunger;adj=hungry;adv=hungrily"),
  W("delicious","adj","/dɪˈlɪʃ.əs/","","[adj] ngon","This pho is delicious."),
  W("cook","v, n","/kʊk/","","[v] nấu ăn; [n] đầu bếp","My father can cook very well.","n=cooker;v=cook")
 ]},
 {key:"a1-family-er",type:"family",icon:"fa-person-chalkboard",title:"Word family: Hành động → Người làm (-er)",desc:"Từ động từ thêm -er để chỉ người làm việc đó.",words:[
  W("teach","v","/tiːtʃ/","","[v] dạy","She teaches English at a primary school.","n=teacher;v=teach"),
  W("teacher","n","/ˈtiː.tʃər/","/ˈtiː.tʃɚ/","[n] giáo viên","Our teacher is very kind.","n=teacher;v=teach"),
  W("drive","v","/draɪv/","","[v] lái (xe)","Can you drive a car?","n=driver;v=drive"),
  W("driver","n","/ˈdraɪ.vər/","/ˈdraɪ.vɚ/","[n] tài xế, người lái xe","The bus driver stopped at the school.","n=driver;v=drive"),
  W("sing","v","/sɪŋ/","","[v] hát","Children love to sing songs.","n=singer;v=sing"),
  W("singer","n","/ˈsɪŋ.ər/","/ˈsɪŋ.ɚ/","[n] ca sĩ","She wants to become a famous singer.","n=singer;v=sing"),
  W("work","v, n","/wɜːk/","/wɝːk/","[v] làm việc; [n] công việc","My parents work from Monday to Friday.","n=worker;v=work"),
  W("worker","n","/ˈwɜː.kər/","/ˈwɝː.kɚ/","[n] công nhân, người lao động","The factory has 200 workers.","n=worker;v=work")
 ]}
]},
{code:"A2",name:"Sơ cấp",desc:"Giao tiếp tình huống quen thuộc",sets:[
 {key:"a2-travel",type:"topic",icon:"fa-plane-departure",title:"Du lịch & Phương tiện",desc:"Sân bay, vé, hành lý và chuyến đi.",words:[
  W("airport","n","/ˈeə.pɔːt/","/ˈer.pɔːrt/","[n] sân bay","We arrived at the airport two hours early."),
  W("ticket","n","/ˈtɪk.ɪt/","","[n] vé","I bought a train ticket to Hanoi."),
  W("passport","n","/ˈpɑːs.pɔːt/","/ˈpæs.pɔːrt/","[n] hộ chiếu","Don't forget your passport!"),
  W("luggage","n","/ˈlʌɡ.ɪdʒ/","","[n] hành lý","How much luggage can I take on the plane?"),
  W("journey","n","/ˈdʒɜː.ni/","/ˈdʒɝː.ni/","[n] chuyến đi, hành trình","The journey from Saigon to Da Lat takes seven hours."),
  W("abroad","adv","/əˈbrɔːd/","/əˈbrɑːd/","[adv] ở nước ngoài, ra nước ngoài","She wants to study abroad next year."),
  W("book","v, n","/bʊk/","","[v] đặt (phòng, vé); [n] quyển sách","We booked a hotel near the beach.","n=booking;v=book"),
  W("delay","n, v","/dɪˈleɪ/","","[n] sự chậm trễ; [v] trì hoãn, làm chậm","Our flight was delayed because of the storm.")
 ]},
 {key:"a2-health",type:"topic",icon:"fa-heart-pulse",title:"Sức khỏe & Cơ thể",desc:"Triệu chứng, đi khám và giữ gìn sức khỏe.",words:[
  W("headache","n","/ˈhed.eɪk/","","[n] chứng đau đầu","I have a terrible headache."),
  W("fever","n","/ˈfiː.vər/","/ˈfiː.vɚ/","[n] sốt, cơn sốt","The child has a high fever."),
  W("medicine","n","/ˈmed.ɪ.sən/","","[n] thuốc; y học","Take this medicine twice a day.","",[V("UK (cách 2, nói nhanh)","/ˈmed.sən/","","")]),
  W("exercise","n, v","/ˈek.sə.saɪz/","/ˈek.sɚ.saɪz/","[n] sự tập thể dục; bài tập; [v] tập thể dục","Regular exercise keeps you healthy."),
  W("healthy","adj","/ˈhel.θi/","","[adj] khỏe mạnh; tốt cho sức khỏe","She eats a healthy diet.","n=health;adj=healthy;adv=healthily"),
  W("stomach","n","/ˈstʌm.ək/","","[n] dạ dày, bụng","My stomach hurts."),
  W("appointment","n","/əˈpɔɪnt.mənt/","","[n] cuộc hẹn (khám bệnh, gặp mặt)","I have a dentist appointment at 3 p.m."),
  W("rest","n, v","/rest/","","[n] sự nghỉ ngơi; phần còn lại; [v] nghỉ ngơi","You should rest for a few days.")
 ]},
 {key:"a2-family-ful",type:"family",icon:"fa-face-smile",title:"Word family: happy · care · help",desc:"Luyện chuyển đổi tính từ – danh từ – trạng từ.",words:[
  W("happy","adj","/ˈhæp.i/","","[adj] vui vẻ, hạnh phúc","The children look very happy today.","n=happiness;adj=happy;adv=happily"),
  W("happiness","n","/ˈhæp.i.nəs/","","[n] niềm hạnh phúc","Money cannot buy happiness.","n=happiness;adj=happy;adv=happily"),
  W("happily","adv","/ˈhæp.əl.i/","","[adv] một cách vui vẻ","They lived happily together.","n=happiness;adj=happy;adv=happily"),
  W("care","n, v","/keər/","/ker/","[n] sự chăm sóc; sự cẩn thận; [v] quan tâm","Handle the glasses with care.","n=care;adj=careful;adv=carefully"),
  W("careful","adj","/ˈkeə.fəl/","/ˈker.fəl/","[adj] cẩn thận","Be careful when you cross the road.","n=care;adj=careful;adv=carefully"),
  W("carefully","adv","/ˈkeə.fəl.i/","/ˈker.fəl.i/","[adv] một cách cẩn thận","Please read the instructions carefully.","n=care;adj=careful;adv=carefully"),
  W("help","v, n","/help/","","[v] giúp đỡ; [n] sự giúp đỡ","Can you help me with my homework?","v=help;adj=helpful;adv=helpfully"),
  W("helpful","adj","/ˈhelp.fəl/","","[adj] hữu ích, hay giúp đỡ","Thank you, that was very helpful.","v=help;adj=helpful;adv=helpfully")
 ]}
]},
{code:"B1",name:"Trung cấp",desc:"Công việc, xã hội và môi trường",sets:[
 {key:"b1-work",type:"topic",icon:"fa-briefcase",title:"Công việc & Nghề nghiệp",desc:"Phỏng vấn, đồng nghiệp, lương và thăng tiến.",words:[
  W("salary","n","/ˈsæl.ər.i/","/ˈsæl.ɚ.i/","[n] lương (tháng/năm)","She earns a good salary."),
  W("interview","n, v","/ˈɪn.tə.vjuː/","/ˈɪn.t̬ɚ.vjuː/","[n] cuộc phỏng vấn; [v] phỏng vấn","I have a job interview tomorrow morning.","n=interview;v=interview"),
  W("colleague","n","/ˈkɒl.iːɡ/","/ˈkɑː.liːɡ/","[n] đồng nghiệp","My colleagues helped me finish the report."),
  W("deadline","n","/ˈded.laɪn/","","[n] hạn chót","The deadline for the project is Friday."),
  W("experience","n, v","/ɪkˈspɪə.ri.əns/","/ɪkˈspɪr.i.əns/","[n] kinh nghiệm; trải nghiệm; [v] trải qua","Do you have any experience in marketing?","n=experience;adj=experienced"),
  W("apply","v","/əˈplaɪ/","","[v] nộp đơn, ứng tuyển; áp dụng","He applied for a job at a bank.","n=application;v=apply"),
  W("responsible","adj","/rɪˈspɒn.sə.bəl/","/rɪˈspɑːn.sə.bəl/","[adj] chịu trách nhiệm; có trách nhiệm","Who is responsible for this mistake?","n=responsibility;adj=responsible;adv=responsibly"),
  W("promote","v","/prəˈməʊt/","/prəˈmoʊt/","[v] thăng chức; quảng bá, thúc đẩy","She was promoted to manager last year.","n=promotion;v=promote")
 ]},
 {key:"b1-environment",type:"topic",icon:"fa-leaf",title:"Môi trường & Thiên nhiên",desc:"Ô nhiễm, lũ lụt, tái chế và năng lượng.",words:[
  W("pollution","n","/pəˈluː.ʃən/","","[n] sự ô nhiễm","Air pollution is a serious problem in big cities.","n=pollution;v=pollute;adj=polluted"),
  W("flood","n, v","/flʌd/","","[n] lũ lụt; [v] làm ngập, tràn ngập","Heavy rain caused floods in many districts."),
  W("recycle","v","/ˌriːˈsaɪ.kəl/","","[v] tái chế","We recycle paper and plastic bottles.","n=recycling;v=recycle;adj=recyclable"),
  W("climate","n","/ˈklaɪ.mət/","","[n] khí hậu","Climate change affects everyone."),
  W("protect","v","/prəˈtekt/","","[v] bảo vệ","We must protect endangered animals.","n=protection;v=protect;adj=protective"),
  W("waste","n, v","/weɪst/","","[n] rác thải; sự lãng phí; [v] lãng phí","Don't waste water.","n=waste;v=waste;adj=wasteful"),
  W("species","n","/ˈspiː.ʃiːz/","","[n] loài (sinh vật)","Many species are in danger of extinction."),
  W("renewable","adj","/rɪˈnjuː.ə.bəl/","/rɪˈnuː.ə.bəl/","[adj] có thể tái tạo","Solar and wind are renewable energy sources.","v=renew;adj=renewable")
 ]},
 {key:"b1-family-decide",type:"family",icon:"fa-trophy",title:"Word family: decide · succeed · compete",desc:"Danh – Động – Tính – Trạng của 3 từ hay gặp trong đề thi.",words:[
  W("decide","v","/dɪˈsaɪd/","","[v] quyết định","We decided to stay at home.","n=decision;v=decide;adj=decisive;adv=decisively"),
  W("decision","n","/dɪˈsɪʒ.ən/","","[n] sự quyết định, quyết định","It was a difficult decision.","n=decision;v=decide;adj=decisive;adv=decisively"),
  W("decisive","adj","/dɪˈsaɪ.sɪv/","","[adj] quyết đoán; mang tính quyết định","A good leader must be decisive.","n=decision;v=decide;adj=decisive;adv=decisively"),
  W("succeed","v","/səkˈsiːd/","","[v] thành công; kế nhiệm","She succeeded in passing the exam.","n=success;v=succeed;adj=successful;adv=successfully"),
  W("success","n","/səkˈses/","","[n] sự thành công","The party was a great success.","n=success;v=succeed;adj=successful;adv=successfully"),
  W("successful","adj","/səkˈses.fəl/","","[adj] thành công","He is a successful businessman.","n=success;v=succeed;adj=successful;adv=successfully"),
  W("successfully","adv","/səkˈses.fəl.i/","","[adv] một cách thành công","The team successfully completed the project.","n=success;v=succeed;adj=successful;adv=successfully"),
  W("compete","v","/kəmˈpiːt/","","[v] cạnh tranh, thi đấu","Ten teams will compete in the final.","n=competition;v=compete;adj=competitive;adv=competitively"),
  W("competition","n","/ˌkɒm.pəˈtɪʃ.ən/","/ˌkɑːm.pəˈtɪʃ.ən/","[n] cuộc thi; sự cạnh tranh","She won first prize in a singing competition.","n=competition;v=compete;adj=competitive;adv=competitively"),
  W("competitive","adj","/kəmˈpet.ɪ.tɪv/","/kəmˈpet̬.ə.t̬ɪv/","[adj] cạnh tranh; có tính cạnh tranh","The job market is very competitive.","n=competition;v=compete;adj=competitive;adv=competitively")
 ]}
]},
{code:"B2",name:"Trung cao cấp",desc:"Công nghệ, truyền thông, từ đa phát âm",sets:[
 {key:"b2-tech",type:"topic",icon:"fa-microchip",title:"Công nghệ & Truyền thông",desc:"Thiết bị, dữ liệu, mạng xã hội và quảng cáo.",words:[
  W("device","n","/dɪˈvaɪs/","","[n] thiết bị","You can study on any device."),
  W("download","v, n","/ˌdaʊnˈləʊd/","/ˈdaʊn.loʊd/","[v] tải xuống; [n] bản tải xuống","Download the app for free.","",[V("Danh từ (n)","/ˈdaʊn.ləʊd/","/ˈdaʊn.loʊd/","a free download")]),
  W("privacy","n","/ˈprɪv.ə.si/","/ˈpraɪ.və.si/","[n] sự riêng tư, quyền riêng tư","Social media can threaten your privacy.","n=privacy;adj=private;adv=privately",[V("UK (cách đọc 2)","/ˈpraɪ.və.si/","","")]),
  W("algorithm","n","/ˈæl.ɡə.rɪ.ðəm/","","[n] thuật toán","The algorithm recommends videos you might like."),
  W("reliable","adj","/rɪˈlaɪ.ə.bəl/","","[adj] đáng tin cậy","Is this source of information reliable?","n=reliability;v=rely;adj=reliable;adv=reliably"),
  W("influence","n, v","/ˈɪn.flu.əns/","","[n] sự ảnh hưởng; [v] ảnh hưởng, tác động","Influencers have a strong influence on young people.","n=influence;adj=influential"),
  W("advertisement","n","/ədˈvɜː.tɪs.mənt/","/ˌæd.vɚˈtaɪz.mənt/","[n] mẩu quảng cáo","I hate advertisements that pop up on the screen.","n=advertisement;v=advertise"),
  W("update","v, n","/ʌpˈdeɪt/","","[v] cập nhật; [n] bản cập nhật","Remember to update your software regularly.","",[V("Động từ (v)","/ʌpˈdeɪt/","","to update the app"),V("Danh từ (n)","/ˈʌp.deɪt/","","a software update")])
 ]},
 {key:"b2-heteronyms",type:"pron",icon:"fa-code-branch",title:"Từ đổi cách đọc theo từ loại (Heteronyms)",desc:"Cùng cách viết nhưng đọc khác nhau — chú ý trọng âm!",words:[
  W("record","n, v","/ˈrek.ɔːd/","/ˈrek.ɚd/","[n] hồ sơ, biên bản; kỷ lục; đĩa nhạc; [v] ghi lại, thu âm","She broke the world record in the 100 metres.","",[V("Danh từ (n)","/ˈrek.ɔːd/","/ˈrek.ɚd/","a world record"),V("Động từ (v)","/rɪˈkɔːd/","/rɪˈkɔːrd/","to record a song")]),
  W("present","n, adj, v","/ˈprez.ənt/","","[n] món quà; hiện tại; [adj] có mặt; [v] trình bày; trao tặng","Thank you for the lovely present.","n=presentation;v=present;adj=present",[V("Danh từ / Tính từ","/ˈprez.ənt/","","a birthday present"),V("Động từ (v)","/prɪˈzent/","","to present a report")]),
  W("object","n, v","/ˈɒb.dʒɪkt/","/ˈɑːb.dʒɪkt/","[n] đồ vật; mục tiêu; tân ngữ; [v] phản đối","There is a strange object on the table.","n=objection;v=object;adj=objective",[V("Danh từ (n)","/ˈɒb.dʒɪkt/","/ˈɑːb.dʒɪkt/","a strange object"),V("Động từ (v)","/əbˈdʒekt/","","I object to that")]),
  W("increase","n, v","/ˈɪn.kriːs/","","[n] sự gia tăng; [v] tăng, làm tăng","There has been a sharp increase in house prices.","",[V("Danh từ (n)","/ˈɪn.kriːs/","","an increase"),V("Động từ (v)","/ɪnˈkriːs/","","prices increase")]),
  W("content","n, adj","/ˈkɒn.tent/","/ˈkɑːn.tent/","[n] nội dung; [adj] hài lòng, mãn nguyện","The content of the course is very practical.","",[V("Danh từ (n)","/ˈkɒn.tent/","/ˈkɑːn.tent/","the content"),V("Tính từ (adj)","/kənˈtent/","","I am content")]),
  W("live","v, adj","/lɪv/","","[v] sống, sinh sống; [adj] trực tiếp (phát sóng); còn sống","Where do you live?","",[V("Động từ: sống","/lɪv/","","I live here"),V("Tính/Trạng từ: trực tiếp","/laɪv/","","live music")]),
  W("read","v","/riːd/","","[v] đọc (hiện tại /riːd/; quá khứ & V3 /red/)","I read a book every week.","n=reader;v=read",[V("Hiện tại","/riːd/","","I read every day"),V("Quá khứ / V3","/red/","","I have read it")]),
  W("lead","v, n","/liːd/","","[v] dẫn dắt, lãnh đạo; dẫn đến; [n] vị trí dẫn đầu; chì (kim loại, đọc /led/)","Good teachers lead by example.","n=leader;v=lead;adj=leading",[V("Động từ: dẫn dắt","/liːd/","","to lead a team"),V("Danh từ: chì (kim loại)","/led/","","lead poisoning")]),
  W("desert","n, v","/ˈdez.ət/","/ˈdez.ɚt/","[n] sa mạc; [v] bỏ rơi, rời bỏ; đào ngũ","The Sahara is the largest hot desert in the world.","",[V("Danh từ: sa mạc","/ˈdez.ət/","/ˈdez.ɚt/","the Sahara desert"),V("Động từ: bỏ rơi","/dɪˈzɜːt/","/dɪˈzɝːt/","to desert a friend")])
 ]},
 {key:"b2-family-create",type:"family",icon:"fa-lightbulb",title:"Word family: economy · create · rely",desc:"Phân biệt economic / economical, creation / creativity…",words:[
  W("economy","n","/iˈkɒn.ə.mi/","/iˈkɑː.nə.mi/","[n] nền kinh tế; sự tiết kiệm","The economy grew by 6% last year.","n=economy;v=economize;adj=economic;adv=economically"),
  W("economic","adj","/ˌiː.kəˈnɒm.ɪk/","/ˌiː.kəˈnɑː.mɪk/","[adj] (thuộc) kinh tế","The country is facing economic problems.","n=economy;v=economize;adj=economic;adv=economically",[V("Cách đọc khác","/ˌek.əˈnɒm.ɪk/","/ˌek.əˈnɑː.mɪk/","")]),
  W("economical","adj","/ˌiː.kəˈnɒm.ɪ.kəl/","/ˌiː.kəˈnɑː.mɪ.kəl/","[adj] tiết kiệm, không tốn kém","This car is very economical to run.","n=economy;v=economize;adj=economical;adv=economically"),
  W("create","v","/kriˈeɪt/","","[v] tạo ra, sáng tạo","The new factory will create 500 jobs.","n=creation;v=create;adj=creative;adv=creatively"),
  W("creative","adj","/kriˈeɪ.tɪv/","/kriˈeɪ.t̬ɪv/","[adj] sáng tạo","She is a very creative designer.","n=creativity;v=create;adj=creative;adv=creatively"),
  W("creativity","n","/ˌkriː.eɪˈtɪv.ə.ti/","/ˌkriː.eɪˈtɪv.ə.t̬i/","[n] sự sáng tạo, óc sáng tạo","The job requires creativity.","n=creativity;v=create;adj=creative;adv=creatively"),
  W("rely","v","/rɪˈlaɪ/","","[v] dựa vào, tin cậy","You can rely on me.","n=reliance;v=rely;adj=reliable;adv=reliably"),
  W("reliance","n","/rɪˈlaɪ.əns/","","[n] sự phụ thuộc, sự tin cậy","Our reliance on smartphones is growing.","n=reliance;v=rely;adj=reliable;adv=reliably"),
  W("reliably","adv","/rɪˈlaɪ.ə.bli/","","[adv] một cách đáng tin cậy","The system works reliably.","n=reliance;v=rely;adj=reliable;adv=reliably")
 ]}
]},
{code:"C1",name:"Cao cấp",desc:"Thương mại, luật và lập luận học thuật",sets:[
 {key:"c1-trade-law",type:"topic",icon:"fa-scale-balanced",title:"Thương mại quốc tế & Luật",desc:"Thuế quan, hạn ngạch, trọng tài, hợp đồng.",words:[
  W("tariff","n","/ˈtær.ɪf/","/ˈter.ɪf/","[n] thuế quan, biểu thuế","The government imposed a 25% tariff on imported steel."),
  W("quota","n","/ˈkwəʊ.tə/","/ˈkwoʊ.t̬ə/","[n] hạn ngạch","There is a strict import quota on sugar."),
  W("dumping","n","/ˈdʌm.pɪŋ/","","[n] bán phá giá","The WTO allows anti-dumping duties in certain cases."),
  W("arbitration","n","/ˌɑː.bɪˈtreɪ.ʃən/","/ˌɑːr.bəˈtreɪ.ʃən/","[n] trọng tài (giải quyết tranh chấp)","The dispute was settled through arbitration.","n=arbitration;v=arbitrate;adj=arbitral"),
  W("jurisdiction","n","/ˌdʒʊə.rɪsˈdɪk.ʃən/","/ˌdʒʊr.ɪsˈdɪk.ʃən/","[n] quyền tài phán, thẩm quyền xét xử","The court has no jurisdiction over this case."),
  W("liability","n","/ˌlaɪ.əˈbɪl.ə.ti/","/ˌlaɪ.əˈbɪl.ə.t̬i/","[n] trách nhiệm pháp lý; khoản nợ phải trả","The seller accepts no liability for damage during shipping.","n=liability;adj=liable"),
  W("embargo","n, v","/ɪmˈbɑː.ɡəʊ/","/ɪmˈbɑːr.ɡoʊ/","[n] lệnh cấm vận; [v] cấm vận","The UN imposed an arms embargo on the country."),
  W("breach","n, v","/briːtʃ/","","[n] sự vi phạm (hợp đồng, luật); [v] vi phạm","Failing to deliver the goods is a breach of contract."),
  W("ratify","v","/ˈræt.ɪ.faɪ/","/ˈræt̬.ə.faɪ/","[v] phê chuẩn (hiệp ước)","Vietnam ratified the CPTPP in 2018.","n=ratification;v=ratify")
 ]},
 {key:"c1-academic",type:"topic",icon:"fa-graduation-cap",title:"Lập luận học thuật",desc:"Từ dùng trong essay, báo cáo, thuyết trình.",words:[
  W("hypothesis","n","/haɪˈpɒθ.ə.sɪs/","/haɪˈpɑː.θə.sɪs/","[n] giả thuyết","The data support our hypothesis.","n=hypothesis;v=hypothesize;adj=hypothetical"),
  W("evaluate","v","/ɪˈvæl.ju.eɪt/","","[v] đánh giá","We need to evaluate the results carefully.","n=evaluation;v=evaluate"),
  W("inevitable","adj","/ɪˈnev.ɪ.tə.bəl/","/ɪˈnev.ə.t̬ə.bəl/","[adj] không thể tránh khỏi","Change is inevitable.","adj=inevitable;adv=inevitably"),
  W("controversial","adj","/ˌkɒn.trəˈvɜː.ʃəl/","/ˌkɑːn.trəˈvɝː.ʃəl/","[adj] gây tranh cãi","Genetic engineering is a controversial topic.","n=controversy;adj=controversial"),
  W("undermine","v","/ˌʌn.dəˈmaɪn/","/ˌʌn.dɚˈmaɪn/","[v] làm suy yếu, phá hoại ngầm","Corruption undermines public trust."),
  W("substantial","adj","/səbˈstæn.ʃəl/","","[adj] đáng kể, lớn","There has been a substantial increase in sales.","n=substance;adj=substantial;adv=substantially"),
  W("advocate","v, n","/ˈæd.və.keɪt/","","[v] ủng hộ, chủ trương; [n] người ủng hộ; luật sư bào chữa","She advocates equal pay for women.","n=advocacy;v=advocate",[V("Động từ (v)","/ˈæd.və.keɪt/","","to advocate change"),V("Danh từ (n)","/ˈæd.və.kət/","","an advocate")]),
  W("coherent","adj","/kəʊˈhɪə.rənt/","/koʊˈhɪr.ənt/","[adj] mạch lạc, chặt chẽ","Your essay needs a more coherent argument.","n=coherence;adj=coherent;adv=coherently")
 ]},
 {key:"c1-family-analyse",type:"family",icon:"fa-magnifying-glass-chart",title:"Word family: analyse · persuade · sustain",desc:"Biến đổi từ loại trong văn viết học thuật.",words:[
  W("analyse","v","/ˈæn.əl.aɪz/","","[v] phân tích (US: analyze)","Scientists analysed the water samples.","n=analysis;v=analyse;adj=analytical;adv=analytically"),
  W("analysis","n","/əˈnæl.ə.sɪs/","","[n] sự phân tích, bản phân tích","A detailed analysis of the data is needed.","n=analysis;v=analyse;adj=analytical;adv=analytically"),
  W("analytical","adj","/ˌæn.əˈlɪt.ɪ.kəl/","/ˌæn.əˈlɪt̬.ɪ.kəl/","[adj] (có tính) phân tích","She has strong analytical skills.","n=analysis;v=analyse;adj=analytical;adv=analytically"),
  W("persuade","v","/pəˈsweɪd/","/pɚˈsweɪd/","[v] thuyết phục","I persuaded him to apply for the job.","n=persuasion;v=persuade;adj=persuasive;adv=persuasively"),
  W("persuasion","n","/pəˈsweɪ.ʒən/","/pɚˈsweɪ.ʒən/","[n] sự thuyết phục","After some persuasion, she agreed.","n=persuasion;v=persuade;adj=persuasive;adv=persuasively"),
  W("persuasive","adj","/pəˈsweɪ.sɪv/","/pɚˈsweɪ.sɪv/","[adj] có sức thuyết phục","He made a persuasive argument.","n=persuasion;v=persuade;adj=persuasive;adv=persuasively"),
  W("sustain","v","/səˈsteɪn/","","[v] duy trì; chịu đựng","It is hard to sustain growth for many years.","n=sustainability;v=sustain;adj=sustainable;adv=sustainably"),
  W("sustainable","adj","/səˈsteɪ.nə.bəl/","","[adj] bền vững","We need sustainable development.","n=sustainability;v=sustain;adj=sustainable;adv=sustainably"),
  W("sustainability","n","/səˌsteɪ.nəˈbɪl.ə.ti/","/səˌsteɪ.nəˈbɪl.ə.t̬i/","[n] tính bền vững","The company is committed to sustainability.","n=sustainability;v=sustain;adj=sustainable;adv=sustainably")
 ]}
]},
{code:"C2",name:"Thành thạo",desc:"Từ học thuật cao cấp và sắc thái tinh tế",sets:[
 {key:"c2-advanced",type:"topic",icon:"fa-feather-pointed",title:"Từ vựng học thuật cao cấp",desc:"Từ 'ăn điểm' trong IELTS Writing band 8+.",words:[
  W("ubiquitous","adj","/juːˈbɪk.wɪ.təs/","/juːˈbɪk.wə.t̬əs/","[adj] có mặt ở khắp nơi","Smartphones are now ubiquitous.","n=ubiquity;adj=ubiquitous;adv=ubiquitously"),
  W("meticulous","adj","/məˈtɪk.jə.ləs/","","[adj] tỉ mỉ, kỹ lưỡng","She keeps meticulous records.","adj=meticulous;adv=meticulously"),
  W("ephemeral","adj","/ɪˈfem.ər.əl/","/ɪˈfem.ɚ.əl/","[adj] phù du, chóng tàn","Fame on social media is often ephemeral."),
  W("exacerbate","v","/ɪɡˈzæs.ə.beɪt/","/ɪɡˈzæs.ɚ.beɪt/","[v] làm trầm trọng thêm","The drought exacerbated food shortages.","n=exacerbation;v=exacerbate"),
  W("paradigm","n","/ˈpær.ə.daɪm/","/ˈper.ə.daɪm/","[n] mô hình, hệ hình","The internet created a new paradigm for business."),
  W("scrutinize","v","/ˈskruː.tɪ.naɪz/","/ˈskruː.t̬ən.aɪz/","[v] xem xét kỹ lưỡng","Auditors will scrutinize the accounts.","n=scrutiny;v=scrutinize"),
  W("pragmatic","adj","/præɡˈmæt.ɪk/","/præɡˈmæt̬.ɪk/","[adj] thực dụng, thực tế","We need a pragmatic approach.","n=pragmatism;adj=pragmatic;adv=pragmatically"),
  W("unprecedented","adj","/ʌnˈpres.ɪ.den.tɪd/","/ʌnˈpres.ə.den.t̬ɪd/","[adj] chưa từng có","AI is developing at an unprecedented rate.")
 ]},
 {key:"c2-nuance",type:"topic",icon:"fa-masks-theater",title:"Sắc thái & Tính cách",desc:"Tính từ tinh tế để mô tả thái độ, con người.",words:[
  W("ambivalent","adj","/æmˈbɪv.ə.lənt/","","[adj] mâu thuẫn, nửa muốn nửa không","I feel ambivalent about moving abroad.","n=ambivalence;adj=ambivalent"),
  W("candid","adj","/ˈkæn.dɪd/","","[adj] thẳng thắn, bộc trực","Thank you for your candid feedback.","n=candour;adj=candid;adv=candidly"),
  W("complacent","adj","/kəmˈpleɪ.sənt/","","[adj] tự mãn","We can't afford to be complacent.","n=complacency;adj=complacent"),
  W("elusive","adj","/iˈluː.sɪv/","","[adj] khó nắm bắt, khó tìm","Success remained elusive for years.","v=elude;adj=elusive"),
  W("frugal","adj","/ˈfruː.ɡəl/","","[adj] tiết kiệm, đạm bạc","Students often live a frugal life.","adj=frugal;adv=frugally"),
  W("nuance","n","/ˈnjuː.ɑːns/","/ˈnuː.ɑːns/","[n] sắc thái (tinh tế)","Translators must capture every nuance.","n=nuance;adj=nuanced"),
  W("resilient","adj","/rɪˈzɪl.i.ənt/","","[adj] kiên cường; đàn hồi","Children are often remarkably resilient.","n=resilience;adj=resilient"),
  W("tenacious","adj","/təˈneɪ.ʃəs/","","[adj] bền bỉ, kiên trì, ngoan cường","She is a tenacious negotiator.","n=tenacity;adj=tenacious;adv=tenaciously")
 ]},
 {key:"c2-family-precise",type:"family",icon:"fa-crosshairs",title:"Word family: ambiguous · articulate · precise",desc:"Dạng từ khó, có từ đổi cách đọc theo từ loại.",words:[
  W("ambiguous","adj","/æmˈbɪɡ.ju.əs/","","[adj] mơ hồ, nước đôi","The wording of the contract is ambiguous.","n=ambiguity;adj=ambiguous;adv=ambiguously"),
  W("ambiguity","n","/ˌæm.bɪˈɡjuː.ə.ti/","/ˌæm.bɪˈɡjuː.ə.t̬i/","[n] sự mơ hồ, tính nước đôi","There is some ambiguity in the law.","n=ambiguity;adj=ambiguous;adv=ambiguously"),
  W("articulate","adj, v","/ɑːˈtɪk.jə.lət/","/ɑːrˈtɪk.jə.lət/","[adj] ăn nói lưu loát, rõ ràng; [v] diễn đạt rõ ràng","She is an articulate speaker.","n=articulation;v=articulate;adj=articulate;adv=articulately",[V("Tính từ (adj)","/ɑːˈtɪk.jə.lət/","/ɑːrˈtɪk.jə.lət/","an articulate speaker"),V("Động từ (v)","/ɑːˈtɪk.jə.leɪt/","/ɑːrˈtɪk.jə.leɪt/","to articulate an idea")]),
  W("articulation","n","/ɑːˌtɪk.jəˈleɪ.ʃən/","/ɑːrˌtɪk.jəˈleɪ.ʃən/","[n] sự diễn đạt; sự phát âm rõ ràng","Clear articulation helps listeners understand you.","n=articulation;v=articulate;adj=articulate;adv=articulately"),
  W("deteriorate","v","/dɪˈtɪə.ri.ə.reɪt/","/dɪˈtɪr.i.ə.reɪt/","[v] xấu đi, suy giảm","Her health deteriorated rapidly.","n=deterioration;v=deteriorate"),
  W("deterioration","n","/dɪˌtɪə.ri.əˈreɪ.ʃən/","/dɪˌtɪr.i.əˈreɪ.ʃən/","[n] sự xấu đi, sự suy thoái","There has been a deterioration in relations between the two countries.","n=deterioration;v=deteriorate"),
  W("precise","adj","/prɪˈsaɪs/","","[adj] chính xác","Please give precise instructions.","n=precision;adj=precise;adv=precisely"),
  W("precision","n","/prɪˈsɪʒ.ən/","","[n] sự chính xác","The machine works with great precision.","n=precision;adj=precise;adv=precisely"),
  W("precisely","adv","/prɪˈsaɪs.li/","","[adv] một cách chính xác; chính xác là","The meeting starts at precisely 9 a.m.","n=precision;adj=precise;adv=precisely")
 ]}
]}
];

/* ===== Ghép kho từ 10 chủ đề × 6 cấp độ (TOPIC_BANK) vào PRESET_LEVELS ===== */
[['collocation','variant'],['phrasal','next'],['idiom','sparkles'],['structure','table'],['linking','clipboard']].forEach(([k,v])=>{if(!ICONS[k]&&ICONS[v])ICONS[k]=ICONS[v];});
(function(){
 const OLD=new Set(['a1-people','a1-food','a2-travel','a2-health','b1-work','b1-environment','b2-tech','c1-trade-law','c1-academic','c2-advanced','c2-nuance']);
 const CUR=new Map();PRESET_LEVELS.forEach(L=>L.sets.forEach(s=>s.words.forEach(w=>{const k=w.term.toLowerCase();if(!CUR.has(k))CUR.set(k,w);})));
 PRESET_LEVELS.forEach(L=>{
  const extras=L.sets.filter(s=>!OLD.has(s.key)).map(s=>({...s,icon:s.type==='pron'?'pron':'family'}));
  const topics=TOPIC_BANK.map(t=>({key:`${t.key}-${L.code.toLowerCase()}`,type:'topic',topic:t.key,kind:t.kind||'',icon:t.key,title:t.title,desc:t.desc,
   words:(t.levels[L.code]||[]).map(([term,pos,uk,us,vi,ex,fam])=>{const c=CUR.get(term.toLowerCase());const cf=c&&Object.values(c.family||{}).some(Boolean)?c.family:null;return{term,pos,ipaUK:uk,ipaUS:fixUS(us)||uk,definition:vi,note:ex,family:cf||famOf(fam||''),variants:c?c.variants:[]};})}));
  extras.forEach(x=>x.words.forEach(w=>{w.ipaUS=fixUS(w.ipaUS);}));
  L.sets=topics.concat(extras);
 });
})();



/* =====================================================================
 * HELPERS (UI-only; pure core logic imported from core-utils.js)
 * ===================================================================== */
const STORE_KEY='linhlam_vocab_v3', OLD_KEY='linhlam_vocab_sets_v2', THEME_KEY='linhlam_theme';
const $=id=>document.getElementById(id);
function fetchT(url,ms=8000){const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),ms);return fetch(url,{signal:ctl.signal}).finally(()=>clearTimeout(t));}

const POS_COLOR={n:'bg-sky-500/15 text-sky-700 dark:text-sky-300',v:'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',adj:'bg-violet-500/15 text-violet-700 dark:text-violet-300',adv:'bg-amber-500/15 text-amber-700 dark:text-amber-300'};
const posColor=p=>POS_COLOR[String(p||'').split(/[ ,]/)[0]]||'bg-slate-500/15 text-slate-600 dark:text-slate-300';
const LEVEL_COLOR={A1:'bg-emerald-500',A2:'bg-teal-500',B1:'bg-sky-500',B2:'bg-indigo-500',C1:'bg-violet-500',C2:'bg-rose-500'};
const levelChip=l=>l?`<span class="chip text-white ${LEVEL_COLOR[l]||'bg-slate-500'}">${esc(l)}</span>`:'';
const TYPE_LABEL={topic:'Chủ đề',family:'Word family',pron:'Phát âm'};

const LOCAL_INDEX=new Map();
PRESET_LEVELS.forEach(L=>L.sets.forEach(s=>s.words.forEach(w=>{const k=w.term.toLowerCase();if(!LOCAL_INDEX.has(k))LOCAL_INDEX.set(k,w);})));
let buildPresetSets=function(){const out=[];PRESET_LEVELS.forEach(L=>L.sets.forEach(s=>out.push({id:'preset-'+s.key,preset:true,level:L.code,type:s.type,topic:s.topic||'',icon:s.icon,title:s.title,category:TYPE_LABEL[s.type]||'Chủ đề',description:s.desc,bestMatchTime:null,cards:s.words.map(w=>normalizeCard({...JSON.parse(JSON.stringify(w)),id:'p-'+s.key+'-'+w.term.toLowerCase().replace(/\s+/g,'-')}))})));return out;};

/* ===== Dictionary lookup (Free Dictionary API + Google dictionary mode) ===== */
async function lookupWord(word){
 const w=String(word).trim(),key=w.toLowerCase();
 const res={term:w,ipaUK:'',ipaUS:'',audio:{},groups:[],example:'',family:null,variants:[],primary:'',source:[]};
 const loc=LOCAL_INDEX.get(key);
 if(loc){res.ipaUK=loc.ipaUK;res.ipaUS=loc.ipaUS;res.family=loc.family;res.example=loc.note;res.variants=loc.variants||[];parseSenses(loc.definition).forEach(s=>res.groups.push({pos:s.pos,en:[],vi:s.text.split(/,\s*/).filter(Boolean)}));res.source.push('Bộ từ tích hợp');}
 const [d,g]=await Promise.all([
  fetchT(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(key)}`).then(r=>r.ok?r.json():null).catch(()=>null),
  fetchT(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&hl=en&dt=t&dt=bd&q=${encodeURIComponent(w)}`).then(r=>r.ok?r.json():null).catch(()=>null)
 ]);
 if(d){const p=parseDictApi(d);if(!res.ipaUK)res.ipaUK=p.uk;if(!res.ipaUS)res.ipaUS=p.us;res.audio={...p.audio,checked:1};
  p.groups.forEach(pg=>{let gr=res.groups.find(x=>x.pos===pg.pos);if(!gr){gr={pos:pg.pos,en:[],vi:[]};res.groups.push(gr);}gr.en=pg.en;});
  if(!res.example){for(const pg of p.groups){const e=pg.en.find(x=>x.ex);if(e){res.example=e.ex;break;}}}
  if(p.groups.length||p.uk)res.source.push('Free Dictionary (Wiktionary)');}
 if(g){const pg=parseGoogle(g);pg.groups.forEach(x=>{let gr=res.groups.find(y=>y.pos===x.pos);if(!gr){gr={pos:x.pos,en:[],vi:[]};res.groups.push(gr);}x.vi.forEach(v=>{if(!gr.vi.some(z=>normVi(z)===normVi(v)))gr.vi.push(v);});});res.primary=pg.primary;if(pg.groups.length||pg.primary)res.source.push('Google (chế độ từ điển)');}
 return res;
}

/* ===== Pronunciation tips ===== */
function pronTips(c,acc){
 const ipa=(acc==='us'?c.ipaUS:c.ipaUK)||c.ipaUK||'';const tips=[];const syl=syllables(ipa);const si=syl.findIndex(x=>x.st===1);
 if(syl.length>1&&si>=0)tips.push(`Trọng âm rơi vào âm tiết thứ <b>${si+1}</b> <b class="ipa">/${esc(syl[si].t)}/</b> — đọc âm này to, dài và cao giọng hơn.`);
 const core=ipa.replace(/[\/ˈˌ.ːˑ\s]/g,'');
 if(/[θð]/.test(core))tips.push('Âm <b class="ipa">/θ/, /ð/</b>: đặt đầu lưỡi giữa hai hàm răng rồi đẩy hơi — không đọc thành /t/, /d/ hay "th" tiếng Việt.');
 const fin=(core.match(/(tʃ|dʒ|[ptkbdɡfvsʃʒθðlz])$/)||[])[0];
 if(fin)tips.push(`Đừng nuốt âm cuối <b class="ipa">/${esc(fin)}/</b> — người Việt hay bỏ âm này; bật nhẹ hơi ở cuối từ.`);
 if(/ː/.test(ipa))tips.push('Có nguyên âm dài (dấu <b class="ipa">ː</b>): kéo dài hơi hơn so với nguyên âm ngắn.');
 if(/æ/.test(ipa))tips.push('Âm <b class="ipa">/æ/</b>: mở miệng rộng, âm nằm giữa "a" và "e".');
 if(/(s[ptk]|[pbtdkɡf][lr]|θr|ʃr)/.test(core))tips.push('Có cụm phụ âm: đọc liền mạch, không chèn âm "ơ" vào giữa.');
 return tips.slice(0,3);
}

/* =====================================================================
 * APP
 * ===================================================================== */
const app={
 data:null,view:'library',currentSetId:null,mode:'flashcards',levelFilter:'all',search:'',reviewSet:null,
 fcView:'single',fcFilter:'all',fcDeck:[],fcIndex:0,fcFlipped:false,mem:null,
 czMode:'pos',cz:null,qz:null,sc:null,mt:null,spk:null,speakScope:'word',t2Drafts:{},t2Feedback:{},rec:{active:false},lastRec:null,
 rowState:{},editingSetId:null,acTimers:{},extracted:[],_saveT:null,_dirty:false,

 get sets(){return this.data.sets;},
 get accent(){return(this.data&&this.data.prefs&&this.data.prefs.accent)||'uk';},

 /* ---------- Init & storage ---------- */
 init(){
  this.load();this.initTheme();this.updateAccentBtn();this.updateSoundBtn();this.bindKeys();this.bindDelegatedEvents();
  document.addEventListener('click',e=>{if(!e.target.closest('.ac-wrap'))document.querySelectorAll('.ac-drop').forEach(d=>d.classList.add('hidden'));});
  if('speechSynthesis' in window){speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>speechSynthesis.getVoices();}
  window.addEventListener('beforeunload',()=>this.flushPending());
  window.addEventListener('pagehide',()=>this.flushPending());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.flushPending();});
  if(this.paintStaticIcons)this.paintStaticIcons();
  this.go('library');
 },
 setLastRec(url){
  if(this.lastRec&&this.lastRec!==url){try{URL.revokeObjectURL(this.lastRec);}catch(e){}}
  this.lastRec=url||null;
 },
 flushPending(){
  if(this._saveT||this._dirty){
   clearTimeout(this._saveT);this._saveT=null;
   this.persist(true);
  }else{
   this.persist(false);
  }
  if(this.pushNow)this.pushNow();
 },
 load(){
  let d=null;try{d=JSON.parse(localStorage.getItem(STORE_KEY)||'null');}catch(e){}
  if(!d||!Array.isArray(d.sets)){
   d={version:3,sets:[],daily:{},prefs:{}};
   try{const old=JSON.parse(localStorage.getItem(OLD_KEY)||'null');if(Array.isArray(old))old.forEach(s=>d.sets.push({...s,preset:false,level:'',type:'topic',category:s.category||'Học phần cũ',cards:(s.cards||[]).map(c=>normalizeCard({...c,ipaUK:c.phonetic}))}));}catch(e){}
  }
  d.daily=d.daily||{};d.prefs=Object.assign({accent:'uk',sound:true},d.prefs||{});
  buildPresetSets().forEach(p=>{if(!d.sets.some(s=>s.id===p.id))d.sets.push(p);});
  d.sets.forEach(s=>{s.cards=(s.cards||[]).map(normalizeCard);});
  this.data=d;this.persist();
 },
 persist(){clearTimeout(this._saveT);this._saveT=null;this._dirty=false;try{localStorage.setItem(STORE_KEY,JSON.stringify(this.data));}catch(e){}},
 save(){this._dirty=true;clearTimeout(this._saveT);this._saveT=setTimeout(()=>this.persist(true),250);},
 today(){const k=dayKey();return this.data.daily[k]||(this.data.daily[k]={r:0,ok:0,bad:0,nw:0,pron:0,pronSum:0});},
 logActivity(ok){const d=this.today();d.r++;ok?d.ok++:d.bad++;this.save();},
 grade(c,ok){
  const res=gradeCard(c,ok);
  const d=this.today();if(res.wasNew)d.nw++;this.logActivity(ok);
  if(this.trackLessonStep&&this.currentSetId&&this.currentSetId.startsWith('preset-buoi-')){
   this.trackLessonStep(this.mode==='cloze'?'cz':this.mode==='speak'?'spk':'fc');
  }
 },
 allCards(){const seen=new Set(),out=[];this.sets.forEach(s=>s.cards.forEach(c=>{if(!seen.has(c.id)){seen.add(c.id);out.push(c);}}));return out;},
 findCard(id){for(const s of this.sets){const c=s.cards.find(x=>x.id===id);if(c)return c;}return null;},
 getCurrentSet(){if(this.currentSetId==='__review__')return this.reviewSet;return this.sets.find(s=>s.id===this.currentSetId)||null;},
 streak(){let n=0;const d=new Date();const has=k=>{const x=this.dayStat(k);return x&&(x.r||x.pron);};if(!has(dayKey(d)))d.setDate(d.getDate()-1);while(has(dayKey(d))){n++;d.setDate(d.getDate()-1);}return n;},

 /* ---------- Theme / sound / accent ---------- */
 initTheme(){setTimeout(syncThemeColor,0);const t=localStorage.getItem(THEME_KEY);const dark=t?t==='dark':window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',!!dark);},
 toggleTheme(){const d=document.documentElement.classList.toggle('dark');syncThemeColor();localStorage.setItem(THEME_KEY,d?'dark':'light');},
 setAccent(a){this.data.prefs.accent=a;this.save();this.updateAccentBtn();if(this.view==='study'&&this.mode==='speak'&&this.spk){this.spk.result=null;this.renderSpeak();}},
 toggleAccent(){this.setAccent(this.accent==='uk'?'us':'uk');this.toast(this.accent==='uk'?'Giọng mặc định: Anh – Anh (UK)':'Giọng mặc định: Anh – Mỹ (US)');},
 updateAccentBtn(){const b=$('accent-btn');if(b)b.textContent=this.accent.toUpperCase();},
 toggleSound(){this.data.prefs.sound=!this.data.prefs.sound;this.save();this.updateSoundBtn();},
 updateSoundBtn(){const i=$('sound-icon');if(i)i.className=this.data.prefs.sound?'fa-solid fa-volume-high text-sm':'fa-solid fa-volume-xmark text-sm text-rose-500';},
 playSound(type){
  if(!this.data.prefs.sound)return;
  try{const ctx=this._ctx||(this._ctx=new(window.AudioContext||window.webkitAudioContext)());const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(ctx.destination);const t=ctx.currentTime;
   const seq={flip:[['sine',520,0]],correct:[['triangle',587,0],['triangle',880,.08]],wrong:[['sawtooth',220,0],['sawtooth',160,.1]],win:[['triangle',523,0],['triangle',659,.09],['triangle',784,.18],['triangle',1047,.27]]}[type]||[];
   const dur={flip:.08,correct:.25,wrong:.28,win:.5}[type]||.1;o.type=seq[0]?seq[0][0]:'sine';seq.forEach(s=>o.frequency.setValueAtTime(s[1],t+s[2]));g.gain.setValueAtTime(type==='wrong'?.07:.1,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.start(t);o.stop(t+dur);}catch(e){}
 },

 /* ---------- Voice: dictionary audio + TTS ---------- */
 pickVoice(lang){if(!('speechSynthesis' in window))return null;const vs=speechSynthesis.getVoices();const code=(lang==='us'?'en-US':lang==='vi'?'vi-VN':'en-GB').toLowerCase();const same=vs.filter(v=>v.lang.replace('_','-').toLowerCase()===code);return same.find(v=>/natural|neural|premium|enhanced|google/i.test(v.name))||same[0]||(lang==='vi'?null:vs.find(v=>/^en/i.test(v.lang)))||null;},
 tts(text,lang){if(!('speechSynthesis' in window)||!text)return;lang=lang||this.accent;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(text).replace(/\[[^\]]*\]/g,' '));u.lang=lang==='us'?'en-US':lang==='vi'?'vi-VN':'en-GB';const v=this.pickVoice(lang);if(v)u.voice=v;u.rate=lang==='vi'?1:0.88;speechSynthesis.speak(u);},
 async enrichAudio(c){
  try{const r=await fetchT(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(c.term.toLowerCase())}`,6000);
   if(r.ok){const p=parseDictApi(await r.json());c.audio={...p.audio,checked:1};if(!c.ipaUK&&p.uk)c.ipaUK=p.uk;if(!c.ipaUS&&p.us)c.ipaUS=p.us;}
   else if(r.status===404)c.audio={checked:1};this.save();}catch(e){}
 },
 prefetch(c){if(c&&!(c.audio&&c.audio.checked)&&!/\s/.test(c.term.trim())&&!c._fetching){c._fetching=true;this.enrichAudio(c).finally(()=>{delete c._fetching;});}},
 async playCardAudio(c,acc){
  acc=acc||this.accent;if(!c)return;
  if(/\s/.test(c.term.trim()))return this.tts(c.term,acc);
  if(!(c.audio&&c.audio.checked))await this.enrichAudio(c);
  const a=c.audio||{};const url=a[acc]||(!a.uk&&!a.us?a.any:'');
  if(url){try{await new Audio(url).play();return;}catch(e){}}
  this.tts(c.term,acc);
 },
 say(id,acc){this.playCardAudio(this.findCard(id)||(this.reviewSet&&this.reviewSet.cards.find(x=>x.id===id)),acc);},
 sayNote(id){const c=this.findCard(id)||(this.reviewSet&&this.reviewSet.cards.find(x=>x.id===id));if(c&&c.note)this.tts(c.note,this.accent);},

 /* ---------- Navigation ---------- */
 go(view){
  this.stopMatchTimer();this.stopRecording();
  this.view=view;['library','study','stats'].forEach(v=>$('view-'+v).classList.toggle('hidden',v!==view));
  if(view==='library')this.renderLibrary();else if(view==='stats')this.renderStats();else if(view==='study')this.renderStudy();
  this.updateNav();window.scrollTo({top:0});
 },
 updateNav(){document.querySelectorAll('[data-nav]').forEach(b=>{const n=b.dataset.nav;const on=n==='review'?(this.view==='study'&&this.currentSetId==='__review__'):n===this.view;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});},
 openSet(id){this.currentSetId=id;this.mode='flashcards';this.go('study');},
 openSetMode(id,mode){this.currentSetId=id;this.mode=mode||'flashcards';this.go('study');},
 startReview(ids,mode='flashcards',customTitle=''){
  let cards;
  if(Array.isArray(ids))cards=ids.map(id=>this.findCard(id)).filter(Boolean);
  else cards=this.allCards().filter(isDue).sort((a,b)=>a.srs.box-b.srs.box||a.srs.due-b.srs.due);
  if(!cards.length){
   const learning=this.allCards().filter(c=>c.srs.seen&&c.srs.box<5);
   if(learning.length){cards=shuffle(learning).slice(0,20);this.toast('Chưa có từ đến hạn — ôn thêm các từ đang học nhé!');}
   else{this.toast('Chưa có từ nào cần ôn. Hãy chọn một bộ từ để bắt đầu học!');this.go('library');return;}
  }
  cards=cards.slice(0,40);
  this.reviewSet={id:'__review__',virtual:true,title:customTitle||(Array.isArray(ids)?'Ôn các từ yếu':'Ôn tập hôm nay'),category:'Lặp lại ngắt quãng',description:`${cards.length} từ được chọn theo lịch ôn: từ càng yếu càng được ôn sớm.`,bestMatchTime:null,cards};
  this.currentSetId='__review__';this.mode=mode||'flashcards';this.go('study');
 },

 /* ---------- Library ---------- */
 setLevelFilter(l){this.levelFilter=l;this.renderLibrary();},
 onSearch(v){this.search=v.trim().toLowerCase();this.renderLibraryGrid();},
 renderLibrary(){
  const all=this.allCards(),due=all.filter(isDue).length,learned=all.filter(c=>c.srs.seen).length,mastered=all.filter(c=>cardState(c)==='mastered').length,streak=this.streak();
  const dateStr=new Date().toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'numeric'});
  const filters=[['all','Tất cả'],...PRESET_LEVELS.map(l=>[l.code,l.code]),['mine','Của tôi']];
  $('view-library').innerHTML=`
  <div class="space-y-6">
   <div class="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
    <div class="flex-1 min-w-0">
     <p class="text-xs uppercase tracking-wide text-slate-400 font-semibold">${esc(dateStr)}</p>
     <h1 class="text-lg sm:text-xl font-bold mt-0.5">${due?`${due} từ đến hạn ôn tập`:learned?'Bạn đã ôn hết từ đến hạn':'Chọn một bộ từ bên dưới để bắt đầu'}</h1>
     <p class="text-sm text-slate-500 mt-0.5">${learned} từ đã học · ${mastered} thành thạo · ${streak} ngày liên tiếp</p>
    </div>
    <div class="flex gap-2"><button onclick="app.startReview()" class="btn-primary flex-1 sm:flex-none"><i class="fa-solid fa-rotate"></i>Ôn ngay</button><button onclick="app.go('stats')" class="btn-soft flex-1 sm:flex-none"><i class="fa-solid fa-chart-simple"></i>Thống kê</button></div>
   </div>
   <div class="space-y-3">
    <div class="flex flex-col sm:flex-row gap-2">
     <div class="relative flex-1"><i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i><input aria-label="Tìm bộ từ hoặc từ vựng" value="${esc(this.search)}" oninput="app.onSearch(this.value)" placeholder="Tìm bộ từ hoặc từ vựng (Anh/Việt)…" class="input pl-9"></div>
     <div class="flex gap-2 overflow-x-auto no-scrollbar">
      <button onclick="app.openExtractor()" class="btn-soft whitespace-nowrap"><i class="fa-solid fa-file-import"></i>Nhập PDF/Word</button>
      <button onclick="app.exportBackup()" class="btn-soft whitespace-nowrap" title="Tải file sao lưu để chuyển sang thiết bị khác"><i class="fa-solid fa-download"></i>Sao lưu</button>
      <button onclick="document.getElementById('backup-file').click()" class="btn-soft whitespace-nowrap"><i class="fa-solid fa-upload"></i>Khôi phục</button>
     </div>
    </div>
    <div class="flex gap-1.5 overflow-x-auto no-scrollbar">${filters.map(([k,l])=>`<button type="button" data-act="set-level" data-v="${esc(k)}" class="tab py-1.5 ${this.levelFilter===k?'on':''}">${esc(l)}</button>`).join('')}</div>
   </div>
   <div id="lib-grid" class="space-y-8"></div>
   <div class="text-center"><button onclick="app.confirmResetPresets()" class="text-xs text-slate-400 hover:text-brand-600"><i class="fa-solid fa-arrow-rotate-left mr-1"></i>Khôi phục các bộ có sẵn về trạng thái gốc</button></div>
  </div>`;
  this.renderLibraryGrid();
 },
 renderLibraryGrid(){
  const q=this.search,nq=normVi(q);
  const match=s=>!q||s.title.toLowerCase().includes(q)||s.cards.some(c=>c.term.toLowerCase().includes(q)||normVi(c.definition).includes(nq));
  const groups=[...PRESET_LEVELS.map(l=>({code:l.code,name:`${l.code} · ${l.name}`,desc:l.desc})),{code:'mine',name:'Học phần của tôi',desc:'Bộ bạn tự tạo hoặc nhập từ PDF/Word'}].filter(g=>this.levelFilter==='all'||g.code===this.levelFilter);
  let html='';
  groups.forEach(gp=>{
   const sets=this.sets.filter(s=>(gp.code==='mine'?!s.preset:s.level===gp.code)&&match(s));
   if(!sets.length&&(gp.code!=='mine'||q))return;
   const empty=`<button onclick="app.openEditor()" class="card border-dashed p-5 text-left hover:border-brand-400 transition"><p class="font-semibold"><i class="fa-solid fa-plus text-brand-600 mr-1"></i>Tạo học phần đầu tiên</p><p class="text-xs text-slate-500 mt-1">Gõ vài chữ cái là có gợi ý từ, tự tra phiên âm, âm thanh và nghĩa.</p></button>`;
   html+=`<div class="space-y-3"><div class="flex items-baseline gap-2">${gp.code==='mine'?'':levelChip(gp.code)}<h2 class="font-bold">${esc(gp.name)}</h2><p class="text-xs text-slate-500 hidden sm:block">· ${esc(gp.desc)}</p></div>
   <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${sets.length?sets.map(s=>this.setCardHtml(s)).join(''):empty}</div></div>`;
  });
  $('lib-grid').innerHTML=html||`<div class="card p-10 text-center text-slate-500">Không tìm thấy kết quả cho "${esc(q)}".</div>`;
 },
 setCardHtml(s){
  const n=s.cards.length,pct=n?Math.round(s.cards.reduce((a,c)=>a+strength(c),0)/n*100):0,learned=s.cards.filter(c=>c.srs.seen).length,due=s.cards.filter(isDue).length;
  return`<button type="button" data-act="open-set" data-id="${esc(s.id)}" class="card p-4 text-left hover:border-brand-400 hover:shadow-md transition flex flex-col gap-3">
   <div class="flex items-center justify-between gap-2"><div class="flex gap-1.5">${levelChip(s.level)}<span class="chip bg-slate-500/10 text-slate-500">${esc(s.preset?TYPE_LABEL[s.type]||'Chủ đề':s.category||'Của tôi')}</span></div><span class="text-xs text-slate-400">${n} từ</span></div>
   <div><h3 class="font-semibold leading-snug">${s.icon?`<i class="fa-solid ${esc(s.icon)} text-brand-500 mr-1.5"></i>`:''}${esc(s.title)}</h3><p class="text-xs text-slate-500 line-clamp-2 mt-1">${esc(s.description||'')}</p></div>
   <div class="mt-auto space-y-1.5"><div class="flex justify-between text-[11px] text-slate-500"><span>Độ chắc ${pct}%</span><span>${due?`<b class="text-amber-500">${due} cần ôn</b>`:`${learned}/${n} đã học`}</span></div>
   <div class="h-1.5 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden"><div class="h-full rounded-full bg-brand-500" style="width:${pct}%"></div></div></div></button>`;
 },
 confirmResetPresets(){this.confirm('Khôi phục bộ từ có sẵn?','Các bộ A1→C2 sẽ trở về nội dung gốc và mất tiến độ học của các bộ đó. Học phần của bạn được giữ nguyên.',()=>{const fresh=buildPresetSets();this.data.sets=this.sets.filter(s=>!s.preset).concat(fresh);this.data.presetResetAt=Date.now();this.persist();this.renderLibrary();this.toast('Đã khôi phục bộ từ có sẵn','success');});},

 /* ---------- Backup ---------- */
 exportBackup(){this.persist(false);const blob=new Blob([JSON.stringify(this.snapshot())],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`linhlam-sao-luu-${dayKey()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);this.toast('Đã tải file sao lưu. Mở app trên thiết bị khác → Khôi phục.','success');},
 importBackup(e){const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;f.text().then(t=>{let obj;try{obj=JSON.parse(t);}catch(x){return this.toast('File không hợp lệ','error');}const isSnap=obj&&obj.v===5&&(Array.isArray(obj.mine)||obj.progress||obj.prefs);if(!obj||(!isSnap&&!Array.isArray(obj.sets)))return this.toast('File không phải bản sao lưu Linh&Lâm','error');
  this.confirm('Khôi phục từ bản sao lưu?','Dữ liệu hiện tại trên thiết bị này sẽ được thay bằng bản sao lưu.',()=>{
   if(isSnap){
    this.data=this.restore(obj);
   }else{
    const cleanDailyDev=obj.dailyDev&&typeof obj.dailyDev==='object'?obj.dailyDev:{};
    const dailyOnly=Object.keys(cleanDailyDev).length?{}:(obj.daily&&typeof obj.daily==='object'?obj.daily:{});
    this.data={version:5,sets:(obj.sets||[]).map(s=>({...s,cards:(s.cards||[]).map(normalizeCard)})),daily:dailyOnly,dailyDev:cleanDailyDev,prefs:obj.prefs&&typeof obj.prefs==='object'?obj.prefs:{},deleted:obj.deleted&&typeof obj.deleted==='object'?obj.deleted:{},presetResetAt:Number(obj.presetResetAt)||0,updatedAt:Date.now(),owner:obj.owner||null};
    this.data=this.restore(this.snapshot());
   }
   this.persist(true);this.go('library');this.toast('Đã khôi phục dữ liệu','success');
  });});},

 /* ---------- Study shell ---------- */
 MODES:[['flashcards','fa-clone','Thẻ ghi nhớ'],['cloze','fa-puzzle-piece','Đục lỗ'],['quiz','fa-language','Đoán từ'],['speak','fa-microphone','Phát âm AI'],['scramble','fa-spell-check','Đảo chữ'],['match','fa-bolt','Ghép nhanh'],['list','fa-table-list','Bảng từ']],
 renderStudy(){
  const s=this.getCurrentSet();if(!s){this.go('library');return;}
  $('view-study').innerHTML=`
  <div class="flex items-start justify-between gap-3 mb-4">
   <div class="min-w-0">
    <button onclick="app.go('library')" class="text-sm text-slate-500 hover:text-brand-600 mb-1"><i class="fa-solid fa-arrow-left mr-1"></i>Thư viện</button>
    <div class="flex items-center gap-1.5 flex-wrap">${levelChip(s.level)}<span class="chip bg-slate-500/10 text-slate-500">${esc(s.preset?TYPE_LABEL[s.type]:s.category||'Của tôi')}</span><span class="text-xs text-slate-400">${s.cards.length} từ</span></div>
    <h1 class="text-xl sm:text-2xl font-bold mt-1 leading-tight">${esc(s.title)}</h1>
    <p class="text-sm text-slate-500 mt-0.5">${esc(s.description||'')}</p>
   </div>
   ${s.virtual?'':`<div class="flex gap-1.5 shrink-0">
    <button type="button" class="btn-icon" title="Thêm / sửa từ" aria-label="Thêm hoặc sửa từ" data-act="open-editor" data-id="${esc(s.id)}"><i class="fa-solid fa-pen text-sm"></i></button>
    <button type="button" class="btn-icon" title="Nhập thêm từ PDF/Word" aria-label="Nhập thêm từ PDF hoặc Word" data-act="open-extractor" data-id="${esc(s.id)}"><i class="fa-solid fa-file-import text-sm"></i></button>
    ${s.preset?'':`<button type="button" class="btn-icon hover:!bg-rose-500" title="Xóa học phần" aria-label="Xóa học phần" onclick="app.confirmDeleteSet()"><i class="fa-solid fa-trash-can text-sm"></i></button>`}</div>`}
  </div>
  <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1 mb-5 -mx-4 px-4">${this.MODES.map(([k,i,l])=>`<button type="button" id="tab-${esc(k)}" data-act="switch-mode" data-v="${esc(k)}" class="tab">${ico(k,'w-5 h-5')}${esc(l)}</button>`).join('')}</div>
  <div id="mode-body"></div>`;
  this.switchMode(this.mode||'flashcards');
 },
 switchMode(m){
  this.stopMatchTimer();this.stopRecording();this.mode=m;
  this.MODES.forEach(([k])=>{const t=$('tab-'+k);if(t)t.classList.toggle('on',k===m);});
  const s=this.getCurrentSet();
  if(!s||!s.cards.length){$('mode-body').innerHTML=`<div class="card p-10 text-center text-slate-500">Học phần chưa có từ nào.</div>`;return;}
  ({flashcards:()=>this.initFlashcards(),cloze:()=>this.initCloze(),quiz:()=>this.initQuiz(),speak:()=>this.initSpeak(),scramble:()=>this.initScramble(),match:()=>this.initMatch(),list:()=>this.renderList()})[m]();
 },
 confirmDeleteSet(){const s=this.getCurrentSet();if(!s)return;this.confirm('Xóa học phần này?',`"${s.title}" gồm ${s.cards.length} từ sẽ bị xóa vĩnh viễn.`,()=>{this.data.sets=this.sets.filter(x=>x.id!==s.id);(this.data.deleted=this.data.deleted||{})[s.id]=Date.now();this.persist();this.toast('Đã xóa học phần');this.go('library');});},

 /* ---------- Shared word renderers ---------- */
 ipaRowHtml(c,center=true){
  const b=(acc,ipa)=>`<button type="button" data-act="say" data-id="${esc(c.id)}" data-acc="${esc(acc)}" data-stop="1" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white transition text-sm" title="Nghe giọng ${acc==='uk'?'Anh – Anh':'Anh – Mỹ'}"><span class="text-[10px] font-bold opacity-60">${acc.toUpperCase()}</span><span class="ipa">${esc(ipa||'—')}</span><i class="fa-solid fa-volume-high text-xs"></i></button>`;
  return`<div class="flex flex-wrap ${center?'justify-center':''} gap-2">${b('uk',c.ipaUK)}${b('us',c.ipaUS)}</div>`;
 },
 variantsHtml(c){
  if(!c.variants||!c.variants.length)return'';
  return`<div class="rounded-xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-3 space-y-2 text-left">
   <p class="text-xs font-semibold text-amber-700 dark:text-amber-300"><i class="fa-solid fa-code-branch mr-1"></i>Cách phát âm thay đổi theo ngữ cảnh</p>
   ${c.variants.map(v=>`<div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm"><span class="font-semibold">${esc(v.label)}</span><span class="ipa">UK ${esc(v.uk)}</span>${v.us&&v.us!==v.uk?`<span class="ipa text-slate-500">US ${esc(v.us)}</span>`:''}${v.say?`<button type="button" class="btn-icon w-7 h-7" title="Nghe trong ngữ cảnh" aria-label="Nghe trong ngữ cảnh" data-act="tts" data-text="${esc(v.say)}" data-stop="1"><i class="fa-solid fa-volume-high text-[11px]"></i></button><span class="text-xs italic text-slate-500">“${esc(v.say)}”</span>`:''}</div>`).join('')}</div>`;
 },
 familyHtml(f){f=f||{};const items=[['n','N'],['v','V'],['adj','Adj'],['adv','Adv']].filter(([k])=>f[k]);if(!items.length)return'';return`<div class="flex flex-wrap gap-1.5 items-center"><span class="text-[11px] font-semibold text-slate-400 uppercase">Word family</span>${items.map(([k,l])=>`<span class="chip ${posColor(k)}">${l}: ${esc(f[k])}</span>`).join('')}</div>`;},
 wordDetailHtml(c){
  const senses=parseSenses(c.definition).map(s=>`<div class="flex gap-2 items-start"><span class="chip ${posColor(s.pos)} mt-0.5">${esc(s.pos||'nghĩa')}</span><span class="font-medium">${esc(s.text)}</span></div>`).join('');
  return`<div class="space-y-2">${senses}</div>
   ${c.en?`<p class="text-xs text-slate-500"><b>EN:</b> ${esc(c.en)}</p>`:''}
   ${this.variantsHtml(c)}${this.familyHtml(c.family)}
   ${c.note?`<div class="rounded-xl bg-slate-50 dark:bg-white/5 p-3 text-sm italic flex gap-2 items-start text-left"><button type="button" class="btn-icon w-7 h-7" aria-label="Nghe câu ví dụ" data-act="tts" data-text="${esc(c.note)}" data-stop="1"><i class="fa-solid fa-volume-low text-[11px]"></i></button><span>${highlightTerm(c.note,c.term)}</span></div>`:''}
   <div class="flex gap-4 text-xs pt-1"><a href="${esc(safeHttpUrl(cambridgeUrl(c.term)))}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" class="text-brand-600 dark:text-brand-400 hover:underline">Cambridge Anh–Việt ↗</a><a href="${esc(safeHttpUrl(oxfordUrl(c.term)))}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" class="text-brand-600 dark:text-brand-400 hover:underline">Oxford Learner's ↗</a></div>`;
 },
 stateChip(c){const m=STATE_META[cardState(c)];return`<span class="chip ${m.cls}">${m.label}</span>`;},

 /* ---------- MODE 1: Flashcards ---------- */
 initFlashcards(){
  $('mode-body').innerHTML=`<div class="max-w-3xl mx-auto space-y-4">
   <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold"><button type="button" id="fcv-single" onclick="app.setFcView('single')" class="seg">Thẻ chi tiết</button><button type="button" id="fcv-table" onclick="app.setFcView('table')" class="seg">Lật cặp ghi nhớ</button></div>
    <div id="fc-filters" class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold">${[['all','Tất cả'],['learning','Cần ôn'],['mastered','Đã nhớ']].map(([k,l])=>`<button type="button" id="fcf-${esc(k)}" data-act="fc-filter" data-v="${esc(k)}" class="seg">${esc(l)}</button>`).join('')}<button type="button" onclick="app.shuffleFc()" class="seg" title="Trộn" aria-label="Trộn thẻ"><i class="fa-solid fa-shuffle"></i></button></div>
   </div><div id="fc-area"></div></div>`;
  this.setFcView(this.fcView);
 },
 setFcView(v){this.fcView=v;['single','table'].forEach(k=>$('fcv-'+k).classList.toggle('on',k===v));$('fc-filters').classList.toggle('hidden',v!=='single');v==='single'?this.buildFcDeck():this.initMemory(false);},
 setFcFilter(f){this.fcFilter=f;this.buildFcDeck();},
 buildFcDeck(){
  const s=this.getCurrentSet();['all','learning','mastered'].forEach(k=>$('fcf-'+k).classList.toggle('on',k===this.fcFilter));
  let deck=s.cards.filter(c=>this.fcFilter==='learning'?(cardState(c)!=='mastered'):this.fcFilter==='mastered'?cardState(c)==='mastered':true);
  if(!deck.length&&this.fcFilter!=='all'){this.toast(this.fcFilter==='mastered'?'Chưa có từ nào đã nhớ':'Không còn từ cần ôn');this.fcFilter='all';return this.buildFcDeck();}
  this.fcDeck=deck;this.fcIndex=0;
  $('fc-area').innerHTML=`
   <div id="fc-stage" tabindex="0" role="button" aria-label="Lật thẻ ghi nhớ" data-kbd-click="flip-card" class="perspective h-[27rem] sm:h-[28rem] cursor-pointer select-none" onclick="app.flipCard()">
    <div id="fc-card" class="flipper">
     <div class="face card p-5 sm:p-7 flex flex-col shadow-sm"><div class="flex justify-between items-center text-xs text-slate-400"><span id="fc-state"></span><span id="fc-count"></span></div><div id="fc-front" class="my-auto text-center space-y-4"></div><p class="text-center text-xs text-slate-400">Chạm để lật · <kbd>Space</kbd> / <kbd>Enter</kbd></p></div>
     <div class="face back card p-5 sm:p-6 flex flex-col overflow-hidden border-brand-300 dark:border-brand-500/40"><div id="fc-back" class="overflow-y-auto flex-1 space-y-3 pr-1 text-left"></div></div>
    </div>
   </div>
   <div class="h-1.5 rounded-full bg-slate-200 dark:bg-white/5 overflow-hidden mt-4"><div id="fc-bar" class="h-full bg-brand-500 transition-all"></div></div>
   <div class="grid grid-cols-[1fr_auto_1fr] gap-2 items-center mt-4">
    <button type="button" onclick="app.markFc(false)" class="btn border border-amber-400/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500 hover:text-white"><i class="fa-solid fa-rotate-left"></i><span>Chưa nhớ</span><kbd class="hidden sm:inline">1</kbd></button>
    <div class="flex gap-1.5"><button type="button" class="btn-icon w-11 h-11" aria-label="Thẻ trước" onclick="app.moveFc(-1)"><i class="fa-solid fa-chevron-left"></i></button><button type="button" class="btn-icon w-11 h-11" aria-label="Thẻ tiếp" onclick="app.moveFc(1)"><i class="fa-solid fa-chevron-right"></i></button></div>
    <button type="button" onclick="app.markFc(true)" class="btn border border-emerald-400/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500 hover:text-white"><i class="fa-solid fa-check"></i><span>Đã nhớ</span><kbd class="hidden sm:inline">2</kbd></button>
   </div>`;
  this.renderFc();
 },
 shuffleFc(){this.fcDeck=shuffle(this.fcDeck);this.fcIndex=0;this.renderFc();},
 renderFc(){
  if(!$('fc-card'))return;const c=this.fcDeck[this.fcIndex];if(!c)return;this.fcFlipped=false;$('fc-card').classList.remove('flipped');
  $('fc-state').innerHTML=this.stateChip(c);$('fc-count').textContent=`${this.fcIndex+1} / ${this.fcDeck.length}`;
  $('fc-bar').style.width=`${(this.fcIndex+1)/this.fcDeck.length*100}%`;
  $('fc-front').innerHTML=`${c.pos?`<span class="chip ${posColor(c.pos)}">${esc(c.pos)}</span>`:''}<h2 class="text-4xl sm:text-5xl font-extrabold tracking-tight break-words">${esc(c.term)}</h2><div onclick="event.stopPropagation()">${this.ipaRowHtml(c)}</div>${c.variants.length?'<p class="text-xs text-amber-600 dark:text-amber-400"><i class="fa-solid fa-code-branch mr-1"></i>Có nhiều cách đọc — lật thẻ để xem</p>':''}`;
  $('fc-back').innerHTML=`<div class="flex items-center justify-between gap-2"><h3 class="text-xl font-bold">${esc(c.term)}</h3><span class="ipa text-sm text-slate-500">${esc(this.accent==='us'?c.ipaUS:c.ipaUK)}</span></div>${this.wordDetailHtml(c)}`;
  this.prefetch(c);this.prefetch(this.fcDeck[this.fcIndex+1]);
 },
 flipCard(){if(!this.fcDeck.length)return;this.fcFlipped=!this.fcFlipped;$('fc-card').classList.toggle('flipped',this.fcFlipped);this.playSound('flip');},
 moveFc(d){if(!this.fcDeck.length||!$('fc-card'))return;this.fcIndex=(this.fcIndex+d+this.fcDeck.length)%this.fcDeck.length;this.renderFc();},
 markFc(ok){const c=this.fcDeck[this.fcIndex];if(!c)return;this.grade(c,ok);this.playSound(ok?'correct':'flip');$('fc-state').innerHTML=this.stateChip(c);setTimeout(()=>this.moveFc(1),200);},

 /* Memory flip pairs */
 initMemory(peek){
  const s=this.getCurrentSet();const chosen=shuffle(s.cards).slice(0,Math.min(6,s.cards.length));const deck=[];
  chosen.forEach(c=>{deck.push({uid:'en-'+c.id,pair:c.id,lang:'EN',text:c.term,up:peek,ok:false});deck.push({uid:'vi-'+c.id,pair:c.id,lang:'VI',text:plainDef(c.definition),up:peek,ok:false});});
  this.mem={cards:shuffle(deck),first:null,lock:peek,moves:0,pairs:0,missed:new Set()};
  $('fc-area').innerHTML=`<div class="card p-3 flex flex-wrap items-center justify-between gap-2 mb-4"><p class="text-sm text-slate-500">Lật 2 thẻ để ghép <b>từ tiếng Anh ↔ nghĩa</b>.</p><div class="flex items-center gap-2"><span class="text-xs font-semibold">Lượt: <b id="mem-moves" class="text-brand-600">0</b></span><button type="button" onclick="app.initMemory(true)" class="btn-soft text-xs py-1.5"><i class="fa-solid fa-eye"></i>Nhìn 2s</button><button type="button" onclick="app.initMemory(false)" class="btn-primary text-xs py-1.5"><i class="fa-solid fa-rotate-right"></i>Xáo lại</button></div></div><div id="mem-grid" class="grid grid-cols-3 sm:grid-cols-4 gap-2.5"></div>`;
  this.renderMemory();
  if(peek)setTimeout(()=>{this.mem.cards.forEach(c=>{if(!c.ok)c.up=false;});this.mem.lock=false;this.renderMemory();},2000);
 },
 renderMemory(){const g=$('mem-grid');if(!g)return;g.innerHTML=this.mem.cards.map((c,i)=>`<div tabindex="0" role="button" aria-label="${c.up||c.ok?esc(c.text):`Lật thẻ số ${i+1}`}" data-act="flip-mem" data-id="${esc(c.uid)}" data-kbd-click="flip-mem" class="perspective h-28 sm:h-32 cursor-pointer select-none"><div class="flipper ${c.up||c.ok?'flipped':''}"><div class="face rounded-2xl bg-brand-600 text-white grid place-items-center"><i class="fa-solid fa-book-open text-xl opacity-70"></i></div><div class="face back rounded-2xl p-2 flex flex-col items-center justify-center text-center border-2 ${c.ok?'border-emerald-500 bg-emerald-500/10':'border-brand-400 bg-white dark:bg-ink-card'}"><span class="text-[10px] font-bold text-brand-500">${esc(c.lang)}</span><p class="text-xs sm:text-sm font-semibold line-clamp-3">${esc(c.text)}</p></div></div></div>`).join('');},
 flipMem(uid){
  const M=this.mem;if(!M||M.lock)return;const c=M.cards.find(x=>x.uid===uid);if(!c||c.up||c.ok)return;
  c.up=true;this.playSound('flip');if(c.lang==='EN')this.tts(c.text);this.renderMemory();
  if(!M.first){M.first=c;return;}
  M.moves++;$('mem-moves').textContent=M.moves;const f=M.first;M.first=null;
  const findPairCard=pairId=>this.findCard(pairId)||(this.reviewSet&&this.reviewSet.cards.find(x=>x.id===pairId));
  if(f.pair===c.pair){
   f.ok=c.ok=true;M.pairs++;this.playSound('correct');
   const card=findPairCard(c.pair);if(card)this.grade(card,true);else this.logActivity(true);
   this.renderMemory();
   if(M.pairs*2===M.cards.length){this.playSound('win');this.toast(`Xuất sắc! Hoàn thành sau ${M.moves} lượt`,'success');}
  }else{
   M.lock=true;this.playSound('wrong');
   const cardF=findPairCard(f.pair);
   if(cardF&&!M.missed.has(f.pair)){M.missed.add(f.pair);this.grade(cardF,false);}else this.logActivity(false);
   setTimeout(()=>{f.up=c.up=false;M.lock=false;this.renderMemory();},850);
  }
 },

 /* ---------- MODE 2: Cloze ---------- */
 setCzMode(m){this.czMode=m;this.czExplicit=true;this.initCloze();},
 buildCloze(c,all,mode){
  const m=(c.note||'').match(formsRe(c.term,'i'));if(!m)return null;
  const surface=m[1];const sentence=c.note.replace(formsRe(c.term,'i'),'_____');
  if(mode==='pos'){
   const forms=[...new Set(Object.values(c.family).filter(Boolean).map(x=>x.toLowerCase()))].filter(x=>x!==c.term.toLowerCase());
   if(forms.length<1)return null;
   const opts=[surface,...forms.filter(f=>f!==surface.toLowerCase())];
   const pad=shuffle(all.flatMap(x=>Object.values(x.family).filter(Boolean)).concat(all.map(x=>x.term)).map(x=>x.toLowerCase())).filter(x=>!opts.some(o=>o.toLowerCase()===x));
   while(opts.length<4&&pad.length)opts.push(pad.shift());
   const key=Object.keys(c.family).find(k=>c.family[k]&&c.family[k].toLowerCase()===c.term.toLowerCase())||String(c.pos).split(/[ ,]/)[0];
   const why={n:'Vị trí cần <b>danh từ</b>: sau mạo từ (a/the), tính từ, giới từ, hoặc làm chủ ngữ/tân ngữ.',v:'Vị trí cần <b>động từ</b>: sau chủ ngữ, động từ khuyết thiếu hoặc "to" — chú ý chia đúng thì.',adj:'Vị trí cần <b>tính từ</b>: trước danh từ hoặc sau động từ liên kết (be, seem, become, look…).',adv:'Vị trí cần <b>trạng từ</b>: bổ nghĩa cho động từ, tính từ hoặc cả câu (thường có đuôi -ly).'}[key]||'Chọn đúng dạng từ theo ngữ pháp của câu.';
   return{card:c,answer:surface,sentence,label:`Cần điền: ${POS_LABEL[key]||'dạng từ đúng'}`,hint:plainDef(c.definition),why,options:shuffle(opts)};
  }
  const pool=shuffle(all.filter(x=>x.id!==c.id&&x.term.toLowerCase()!==c.term.toLowerCase())).slice(0,3).map(x=>x.term);
  return{card:c,answer:surface,sentence,label:`Từ loại: ${c.pos||'—'}`,hint:plainDef(c.definition),why:`Đáp án đúng: <b>${esc(surface)}</b> — ${esc(plainDef(c.definition))}`,options:shuffle([surface,...pool])};
 },
 initCloze(){
  const s=this.getCurrentSet();let mode=this.czMode;
  let qs=shuffle(s.cards).map(c=>this.buildCloze(c,s.cards,mode)).filter(Boolean);
  if(!qs.length&&mode==='pos'){mode='context';qs=shuffle(s.cards).map(c=>this.buildCloze(c,s.cards,mode)).filter(Boolean);if(qs.length&&this.czExplicit)this.toast('Bộ này chưa có word family — chuyển sang đục lỗ theo ngữ cảnh');}
  this.czExplicit=false;
  this.cz={mode,list:qs,i:0,ok:0,bad:0,picked:null};this.renderCloze();
 },
 renderCloze(){
  const z=this.cz;const head=`<div class="card p-3 flex flex-wrap items-center justify-between gap-2"><div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold"><button onclick="app.setCzMode('pos')" class="seg ${z.mode==='pos'?'on':''}">Dạng từ (Word form)</button><button onclick="app.setCzMode('context')" class="seg ${z.mode==='context'?'on':''}">Theo ngữ cảnh</button></div><div class="text-xs font-semibold flex gap-3"><span class="text-emerald-600">Đúng ${z.ok}</span><span class="text-rose-500">Sai ${z.bad}</span></div></div>`;
  if(!z.list.length){$('mode-body').innerHTML=`<div class="max-w-2xl mx-auto space-y-4">${head}<div class="card p-8 text-center text-slate-500">Chưa có câu ví dụ chứa từ để tạo câu hỏi. Hãy thêm câu ví dụ trong mục <b>Thêm / sửa từ</b>.</div></div>`;return;}
  const q=z.list[z.i];const done=z.picked!==null;const ok=done&&z.picked.toLowerCase()===q.answer.toLowerCase();
  const sent=esc(q.sentence).replace('_____',done?`<span class="px-2 rounded-lg bg-emerald-500 text-white">${esc(q.answer)}</span>`:'<span class="inline-block min-w-[5rem] border-b-2 border-brand-500 text-brand-500">&nbsp;?&nbsp;</span>');
  $('mode-body').innerHTML=`<div class="max-w-2xl mx-auto space-y-4">${head}
   <div class="card p-5 sm:p-7 space-y-5">
    <div class="flex justify-between items-center text-xs"><span class="font-semibold text-brand-600">Câu ${z.i+1}/${z.list.length}</span><span class="chip bg-violet-500/15 text-violet-700 dark:text-violet-300">${esc(q.label)}</span></div>
    <p class="text-lg sm:text-2xl font-semibold leading-relaxed">${sent}</p>
    <p class="text-sm text-slate-500 italic">Gợi ý nghĩa: ${esc(q.hint)}</p>
    ${z.mode==='pos'?this.familyHtml(q.card.family):''}
    <div class="grid sm:grid-cols-2 gap-2.5">${q.options.map((o,i)=>{const cls=!done?'':o.toLowerCase()===q.answer.toLowerCase()?'right':o.toLowerCase()===z.picked.toLowerCase()?'wrong animate-shake':'dim';return`<button type="button" data-act="pick-cloze" data-idx="${i}" class="opt ${cls}"><span class="chip bg-slate-500/10 text-slate-500">${i+1}</span><span>${esc(o)}</span></button>`;}).join('')}</div>
    ${done?`<div class="rounded-xl p-4 ${ok?'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200':'bg-rose-500/10 text-rose-800 dark:text-rose-200'} flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><p class="font-bold">${ok?'<i class="fa-solid fa-circle-check mr-1"></i>Chính xác!':`<i class="fa-solid fa-circle-xmark mr-1"></i>Chưa đúng — đáp án: ${esc(q.answer)}`}</p><p class="text-sm mt-1">${q.why}</p></div><button onclick="app.nextCloze()" class="btn-primary shrink-0">Câu tiếp <kbd class="hidden sm:inline !border-white/40">Enter</kbd></button></div>`:''}
   </div></div>`;
 },
 pickCloze(i){const z=this.cz;if(z.picked!==null)return;const q=z.list[z.i];z.picked=q.options[i];const ok=z.picked.toLowerCase()===q.answer.toLowerCase();ok?z.ok++:z.bad++;this.grade(q.card,ok);this.playSound(ok?'correct':'wrong');if(ok)this.tts(q.answer);this.renderCloze();},
 nextCloze(){const z=this.cz;z.i=(z.i+1)%z.list.length;z.picked=null;if(z.i===0)z.list=shuffle(z.list);this.renderCloze();},

 /* ---------- MODE 3: Quiz ---------- */
 initQuiz(){const s=this.getCurrentSet();const prev=this.qz||{};this.qz={dir:prev.dir||'en-vi',type:prev.type||'mc',list:shuffle(s.cards).slice(0,20),i:0,ok:0,bad:0,streak:0,wrong:[],answered:false,picked:null,typed:'',reveal:1,spoken:-1};this.prepQuizQ();this.renderQuiz();},
 setQuizDir(d){this.qz.dir=d;this.initQuiz();},
 setQuizType(t){this.qz.type=t;this.initQuiz();},
 prepQuizQ(){const z=this.qz,c=z.list[z.i];if(!c)return;const s=this.getCurrentSet();z.opts=shuffle([c,...shuffle(s.cards.filter(x=>x.id!==c.id&&x.term.toLowerCase()!==c.term.toLowerCase())).slice(0,3)]);z.answered=false;z.picked=null;z.typed='';z.reveal=1;},
 renderQuiz(){
  const z=this.qz;const seg=(act,v,cur,l)=>`<button type="button" data-act="${act}" data-v="${esc(v)}" class="seg ${cur===v?'on':''}">${l}</button>`;
  const head=`<div class="card p-3 flex flex-wrap items-center justify-between gap-2"><div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold">${seg('quiz-dir','en-vi',z.dir,'Anh → Việt')}${seg('quiz-dir','vi-en',z.dir,'Việt → Anh')}${seg('quiz-dir','audio',z.dir,'<i class="fa-solid fa-headphones"></i> Nghe')}</div><div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold">${seg('quiz-type','mc',z.type,'Trắc nghiệm')}${seg('quiz-type','written',z.type,'Tự gõ')}</div></div>`;
  if(z.i>=z.list.length){
   const pct=Math.round(z.ok/z.list.length*100);
   $('mode-body').innerHTML=`<div class="max-w-2xl mx-auto space-y-4">${head}<div class="card p-6 sm:p-8 text-center space-y-5"><h2 class="text-2xl font-bold">Hoàn thành! ${pct}% chính xác</h2><p class="text-slate-500">Đúng ${z.ok} · Sai ${z.bad}</p>${z.wrong.length?`<div class="text-left space-y-2"><p class="text-xs font-semibold uppercase text-rose-500">Từ cần lưu ý</p>${z.wrong.map(c=>`<div class="flex justify-between gap-3 p-2.5 rounded-xl bg-rose-500/5 text-sm"><b>${esc(c.term)}</b><span class="text-right text-slate-600 dark:text-slate-300">${esc(plainDef(c.definition))}</span></div>`).join('')}</div>`:''}<div class="flex gap-2 justify-center">${z.wrong.length?`<button type="button" class="btn-soft" data-act="review-ids" data-ids="${esc(JSON.stringify(z.wrong.map(c=>c.id)))}">Ôn từ sai</button>`:''}<button type="button" class="btn-primary" onclick="app.initQuiz()"><i class="fa-solid fa-rotate-right"></i>Chơi lại</button></div></div></div>`;
   this.playSound('win');return;
  }
  const c=z.list[z.i];let label,prompt,hint='';
  if(z.dir==='en-vi'){label=`Từ tiếng Anh (${c.pos||'word'}) — chọn nghĩa đúng`;prompt=`<h2 class="text-3xl sm:text-4xl font-extrabold">${esc(c.term)}</h2>`;hint=`<span class="ipa">${esc(this.accent==='us'?c.ipaUS:c.ipaUK)}</span>`;}
  else if(z.dir==='vi-en'){label='Nghĩa tiếng Việt — đoán từ tiếng Anh';prompt=`<h2 class="text-xl sm:text-2xl font-bold">${esc(plainDef(c.definition))}</h2>`;hint=c.note?`Ngữ cảnh: “${esc(blankTerm(c.note,c.term))}”`:'';}
  else{label='Nghe và chọn / gõ từ đúng';prompt=`<button type="button" onclick="app.playCardAudio(app.qz.list[app.qz.i])" class="btn-primary text-base px-5 py-3"><i class="fa-solid fa-volume-high"></i>Nghe lại</button>`;hint=`Từ loại: ${esc(c.pos||'—')}`;if(z.spoken!==z.i){z.spoken=z.i;setTimeout(()=>this.playCardAudio(c),150);}}
  let area='';
  if(z.type==='mc'){
   area=`<div class="grid sm:grid-cols-2 gap-2.5">${z.opts.map((o,i)=>{const cls=!z.answered?'':o.id===c.id?'right':o.id===z.picked?'wrong animate-shake':'dim';const txt=z.dir==='en-vi'?plainDef(o.definition):o.term;return`<button type="button" data-act="pick-quiz" data-id="${esc(o.id)}" class="opt ${cls}"><span class="chip bg-slate-500/10 text-slate-500 mt-0.5">${i+1}</span><span>${esc(txt)}</span></button>`;}).join('')}</div>`;
  }else{
   const mask=z.dir!=='en-vi'?c.term.split('').map((ch,i)=>i<z.reveal||ch===' '?ch:'_').join(' '):'';
   area=`<div class="space-y-2">${mask?`<div class="flex justify-between items-center"><p class="font-mono text-brand-600 font-bold tracking-widest">${esc(mask)} <span class="text-xs text-slate-400 tracking-normal">(${c.term.length} ký tự)</span></p><button onclick="app.revealQuiz()" class="text-xs font-semibold text-amber-600"><i class="fa-solid fa-lightbulb"></i> Gợi ý</button></div>`:''}
   <div class="flex gap-2"><input id="qz-input" value="${esc(z.typed)}" ${z.answered?'disabled':''} autocomplete="off" autocapitalize="off" spellcheck="false" onkeydown="if(event.key==='Enter'){event.preventDefault();app.checkWritten();}" placeholder="${z.dir==='en-vi'?'Gõ một nghĩa tiếng Việt…':'Gõ từ tiếng Anh…'}" class="input text-base py-3"><button onclick="app.checkWritten()" class="btn-primary">${z.answered?'Tiếp':'Kiểm tra'}</button></div></div>`;
  }
  $('mode-body').innerHTML=`<div class="max-w-2xl mx-auto space-y-4">${head}
   <div class="card p-5 sm:p-7 space-y-5">
    <div class="flex justify-between text-xs font-semibold"><span class="text-brand-600">Câu ${z.i+1}/${z.list.length}</span><span><span class="text-emerald-600">✓ ${z.ok}</span> · <span class="text-rose-500">✗ ${z.bad}</span> · chuỗi ${z.streak}</span></div>
    <div class="space-y-2 text-center"><p class="text-xs text-slate-400">${label}</p>${prompt}<p class="text-sm text-slate-500 italic">${hint}</p></div>
    ${area}
    ${z.answered?`<div class="rounded-xl p-4 ${z.lastOk?'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200':'bg-rose-500/10 text-rose-800 dark:text-rose-200'} flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><p class="font-bold">${z.lastOk?'Chính xác!':'Chưa đúng'}</p><p class="text-sm">${esc(c.term)} <span class="ipa">${esc(c.ipaUK)}</span> — ${esc(plainDef(c.definition))}</p></div><button onclick="app.nextQuiz()" class="btn-primary shrink-0">Tiếp tục</button></div>`:''}
   </div></div>`;
  if(z.type==='written'&&!z.answered)setTimeout(()=>{const i=$('qz-input');if(i)i.focus();},40);
 },
 revealQuiz(){const z=this.qz;const c=z.list[z.i];const i=$('qz-input');if(i)z.typed=i.value;if(z.reveal<c.term.length)z.reveal++;this.renderQuiz();},
 pickQuiz(id){const z=this.qz;if(z.answered)return;z.picked=id;this.answerQuiz(id===z.list[z.i].id);},
 checkWritten(){
  const z=this.qz;if(z.answered)return this.nextQuiz();const inp=$('qz-input');const val=(inp&&inp.value||'').trim();if(!val)return;z.typed=val;const c=z.list[z.i];let ok;
  if(z.dir==='en-vi'){const a=normVi(val);const ms=parseSenses(c.definition).flatMap(s=>s.text.split(/[,;]/)).map(m=>normVi(m.replace(/\(.*?\)/g,''))).filter(Boolean);ok=a.length>=2&&ms.some(m=>m===a||(a.length>=3&&m.includes(a))||(m.length>=3&&a.includes(m)));}
  else ok=normEn(val)===normEn(c.term);
  this.answerQuiz(ok);
 },
 answerQuiz(ok){const z=this.qz,c=z.list[z.i];z.answered=true;z.lastOk=ok;if(ok){z.ok++;z.streak++;}else{z.bad++;z.streak=0;z.wrong.push(c);}this.grade(c,ok);this.playSound(ok?'correct':'wrong');if(z.dir!=='audio')this.playCardAudio(c);this.renderQuiz();},
 nextQuiz(){this.qz.i++;this.prepQuizQ();this.renderQuiz();},

 /* ---------- MODE 4: Pronunciation AI ---------- */
 initSpeak(){const s=this.getCurrentSet();this.spk={list:shuffle(s.cards),i:0,result:null,session:[]};this.renderSpeak();},
 renderSpeak(){
  const S=this.spk,c=S.list[S.i];if(!c)return;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const syl=syllables(this.accent==='us'?c.ipaUS:c.ipaUK);
  const sylHtml=syl.length>1?`<div class="flex justify-center flex-wrap items-center gap-1 text-lg ipa">${syl.map(x=>`<span class="px-2 py-0.5 rounded-lg ${x.st===1?'bg-brand-600 text-white font-semibold':x.st===2?'bg-brand-500/15 text-brand-700 dark:text-brand-300':'bg-slate-100 dark:bg-white/5'}">${esc(x.t)}</span>`).join('<span class="text-slate-300">·</span>')}</div><p class="text-[11px] text-slate-400">Ô tô đậm = âm tiết mang trọng âm chính</p>`:'';
  const avg=S.session.length?Math.round(S.session.reduce((a,b)=>a+b,0)/S.session.length):null;
  $('mode-body').innerHTML=`<div class="max-w-2xl mx-auto space-y-4">
   <div class="card p-3 flex flex-wrap items-center justify-between gap-2 text-sm">
    <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold"><button class="seg ${this.accent==='uk'?'on':''}" onclick="app.setAccent('uk')">Giọng UK</button><button class="seg ${this.accent==='us'?'on':''}" onclick="app.setAccent('us')">Giọng US</button></div>
    <span class="text-slate-500 text-xs">Từ ${S.i+1}/${S.list.length}${avg!==null?` · Điểm TB phiên: <b class="text-brand-600">${avg}</b>`:''}</span>
   </div>
   ${SR?'':`<div class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Trình duyệt này chưa hỗ trợ nhận dạng giọng nói. Dùng <b>Chrome/Edge</b> (máy tính, Android) hoặc <b>Safari</b> (iPhone) để được chấm điểm. Bạn vẫn có thể ghi âm và tự so với giọng mẫu.</div>`}
   <div class="card p-5 sm:p-7 text-center space-y-4">
    <div class="flex justify-center gap-2">${c.pos?`<span class="chip ${posColor(c.pos)}">${esc(c.pos)}</span>`:''}${c.pron.best?`<span class="chip bg-slate-500/10 text-slate-500">Điểm cao nhất: ${c.pron.best}</span>`:''}</div>
    <h2 class="text-4xl sm:text-5xl font-extrabold tracking-tight break-words">${esc(c.term)}</h2>
    ${sylHtml}${this.ipaRowHtml(c)}
    <p class="text-sm text-slate-500">${esc(plainDef(c.definition))}</p>
    ${this.variantsHtml(c)}
    <div class="pt-2 flex flex-col items-center gap-2"><button id="spk-mic" onclick="app.toggleRecord()" class="mic-btn ${this.rec.active?'recording':''}"><i class="fa-solid ${this.rec.active?'fa-stop':'fa-microphone'}"></i></button><p id="spk-status" class="text-sm text-slate-500">${this.rec.active?'Đang nghe… hãy đọc to, rõ':'1) Nghe mẫu  2) Nhấn micro và đọc to từ trên'}</p></div>
    <div id="spk-result">${S.result?this.speakResultHtml(c,S.result):''}</div>
   </div>
   <div class="flex justify-between gap-2"><button class="btn-soft" onclick="app.moveSpeak(-1)"><i class="fa-solid fa-chevron-left"></i>Trước</button><button class="btn-primary" onclick="app.moveSpeak(1)">Từ tiếp<i class="fa-solid fa-chevron-right"></i></button></div>
   <details class="card p-4 text-sm"><summary class="cursor-pointer font-semibold"><i class="fa-solid fa-circle-info text-brand-500 mr-1"></i>AI chấm điểm như thế nào?</summary><div class="mt-2 space-y-1.5 text-slate-500"><p>Giọng bạn được nhận dạng bởi bộ nhận dạng giọng nói của trình duyệt (giọng ${this.accent==='uk'?'Anh – Anh':'Anh – Mỹ'}). Điểm dựa trên: AI có nhận ra <b>đúng từ</b> không, <b>mức độ tự tin</b> của AI, và <b>độ gần</b> giữa từ AI nghe được với từ mục tiêu.</p><p>Điểm ≥ 90: rất gần chuẩn · 75–89: rõ ràng · 50–74: còn lỗi âm · &lt; 50: cần luyện lại.</p><p>Lưu ý: đây là chấm ở mức <b>từ</b>, chưa phân tích từng âm vị như ELSA; với từ đổi trọng âm (record, present…) hãy tự so sánh bằng nút "Nghe lại giọng bạn".</p></div></details>
  </div>`;
  this.prefetch(c);
 },
 speakResultHtml(c,r){
  if(r.error)return`<div class="rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 p-3 text-sm">${esc(r.error)}</div>`;
  const mine=r.url?`<button class="btn-soft" onclick="app.playMine()"><i class="fa-solid fa-user"></i>Nghe lại giọng bạn</button>`:'';
  const std=r.scope==='sentence'&&c.note?`<button class="btn-soft" onclick="app.tts(app.spk.list[app.spk.i].note)"><i class="fa-solid fa-volume-high"></i>Nghe câu chuẩn</button>`:`<button class="btn-soft" onclick="app.playCardAudio(app.spk.list[app.spk.i])"><i class="fa-solid fa-volume-high"></i>Giọng chuẩn</button>`;
  const tips=pronTips(c,this.accent);
  const tipsHtml=tips.length?`<ul class="text-left text-sm space-y-1.5 text-slate-600 dark:text-slate-300">${tips.map(t=>`<li class="flex gap-2"><i class="fa-solid fa-lightbulb text-amber-500 mt-1 text-xs"></i><span>${t}</span></li>`).join('')}</ul>`:'';
  if(r.manual)return`<div class="space-y-3"><p class="text-sm text-slate-500">Đã ghi âm. Hãy so sánh giọng bạn với giọng chuẩn.</p><div class="flex flex-wrap justify-center gap-2">${std}${mine}</div>${tipsHtml}</div>`;
  const tier=r.score>=90?['Xuất sắc','#10b981','Phát âm rất gần giọng chuẩn!']:r.score>=75?['Tốt','#0ea5e9','Rõ ràng, AI nhận ra đúng từ.']:r.score>=50?['Khá','#f59e0b','AI nghe gần đúng — chú ý các chữ màu đỏ.']:['Cần luyện thêm','#f43f5e','AI chưa nhận ra từ này. Nghe mẫu rồi đọc chậm, rõ từng âm tiết.'];
  const C=2*Math.PI*42,len=r.score/100*C;
  const target=r.target||c.term;
  const ok=diffChars(target,r.heard);const diff=target.split('').map((ch,i)=>ch===' '?' ':`<span class="${ok[i]?'text-emerald-600 dark:text-emerald-400':'text-rose-500 underline decoration-2'}">${esc(ch)}</span>`).join('');
  return`<div class="space-y-4 pt-2 border-t border-slate-100 dark:border-ink-line">
   <div class="flex items-center justify-center gap-5">
    <svg viewBox="0 0 100 100" class="w-24 h-24 -rotate-90"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" class="text-slate-100 dark:text-white/10" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="${tier[1]}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${len} ${C}"/><text x="50" y="50" transform="rotate(90 50 50)" text-anchor="middle" dominant-baseline="central" font-size="26" font-weight="800" fill="${tier[1]}">${r.score}</text></svg>
    <div class="text-left"><p class="text-xl font-bold" style="color:${tier[1]}">${tier[0]}</p><p class="text-sm text-slate-500 max-w-[14rem]">${tier[2]}</p></div>
   </div>
   <div class="text-sm space-y-1"><p class="text-slate-500">AI nghe được: <b class="text-slate-800 dark:text-slate-100">“${esc(r.raw||'—')}”</b></p><p class="${r.scope==='sentence'?'text-base sm:text-lg':'text-2xl'} font-bold tracking-wide">${diff}</p></div>
   <div class="flex flex-wrap justify-center gap-2">${std}${mine}<button class="btn-primary" onclick="app.toggleRecord()"><i class="fa-solid fa-microphone"></i>Thử lại</button></div>
   ${tipsHtml}</div>`;
 },
 async toggleRecord(){
  if(this.rec.active){this.stopRecording();return;}
  const c=this.spk.list[this.spk.i];const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  this.rec={active:true,got:false,err:null,chunks:[],gen:(this.rec.gen||0)+1};const R=this.rec;
  this.spk.result=null;this.renderSpeak();
  try{if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder){const stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!R.active){stream.getTracks().forEach(t=>t.stop());return;}const mr=new MediaRecorder(stream);R.stream=stream;R.mr=mr;
   mr.ondataavailable=e=>{if(e.data&&e.data.size)R.chunks.push(e.data);};
   mr.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(R.chunks.length){const url=URL.createObjectURL(new Blob(R.chunks,{type:mr.mimeType||'audio/webm'}));this.setLastRec(url);if(this.rec===R&&this.spk.result&&!this.spk.result.error){this.spk.result.url=url;const el=$('spk-result');if(el)el.innerHTML=this.speakResultHtml(c,this.spk.result);}}};mr.start();}}
  catch(e){if(!SR){this.stopRecording();this.spk.result={error:'Không truy cập được micro. Hãy cho phép quyền micro (trang cần mở qua https:// hoặc localhost).'};this.renderSpeak();return;}}
  if(SR){
   const r=new SR();R.sr=r;r.lang=this.accent==='us'?'en-US':'en-GB';r.maxAlternatives=5;r.interimResults=false;r.continuous=false;
   r.onresult=e=>{const res=e.results[0];const alts=Array.from(res).map(a=>({t:a.transcript,c:a.confidence}));R.got=true;this.finishSpeak(c,alts);};
   r.onerror=e=>{const map={'no-speech':'Không nghe thấy giọng nói. Hãy đọc to hơn và gần micro hơn.','not-allowed':'Trình duyệt đang chặn micro. Hãy cho phép quyền micro (trang cần chạy qua https:// hoặc localhost).','service-not-allowed':'Trình duyệt không cho phép dịch vụ nhận dạng giọng nói.','network':'Nhận dạng giọng nói cần kết nối Internet.','audio-capture':'Không tìm thấy micro trên thiết bị.','aborted':''};R.err=(e.error in map)?map[e.error]:'Lỗi nhận dạng: '+e.error;};
   r.onend=()=>{if(this.rec!==R)return;this.stopRecording(true);if(!R.got){this.spk.result=R.err?{error:R.err}:R.err===''?null:{error:'Chưa nghe rõ, hãy thử lại.'};this.renderSpeak();}};
   try{r.start();}catch(e){R.err='Không khởi động được nhận dạng giọng nói.';}
   R.timer=setTimeout(()=>{try{r.stop();}catch(e){}},7000);
  }else{R.timer=setTimeout(()=>{this.stopRecording();this.spk.result={manual:true};this.renderSpeak();},3000);}
 },
 stopRecording(fromEnd){
  const R=this.rec;if(!R||!R.active)return;clearTimeout(R.timer);R.active=false;
  if(!fromEnd){try{R.sr&&R.sr.stop();}catch(e){}}
  try{if(R.mr&&R.mr.state==='recording')R.mr.stop();else if(R.stream&&!R.mr)R.stream.getTracks().forEach(t=>t.stop());}catch(e){}
  const mic=$('spk-mic');if(mic){mic.classList.remove('recording');mic.innerHTML='<i class="fa-solid fa-microphone"></i>';}
  const st=$('spk-status');if(st)st.textContent='1) Nghe mẫu  2) Nhấn micro và đọc to từ trên';
 },
 finishSpeak(c,alts){
  this.stopRecording(true);
  const target=this.speakScope==='sentence'&&c.note?c.note:c.term;
  const r=scorePron(target,alts);r.url=null;r.scope=this.speakScope;r.target=target;this.spk.result=r;this.spk.session.push(r.score);
  c.pron.tries++;c.pron.t=Date.now();c.pron.last=r.score;c.pron.best=Math.max(c.pron.best||0,r.score);
  if(this.speakScope==='word')this.recordWeakPhonemes(c,r);
  const d=this.today();d.pron=(d.pron||0)+1;d.pronSum=(d.pronSum||0)+r.score;
  if(this.trackLessonStep&&this.currentSetId&&this.currentSetId.startsWith('preset-buoi-'))this.trackLessonStep('spk');
  this.save();
  this.playSound(r.score>=75?'correct':'wrong');this.renderSpeak();
 },
 recordWeakPhonemes(c,r){
  const found=extractWeakPhonemes(c,r,this.accent);
  if(found.length){
   this.data.prefs.weakPhonemes=mergePhonemeStats(this.data.prefs.weakPhonemes,found,c.term);
  }
 },
 playMine(){const r=this.spk&&this.spk.result;const u=(r&&r.url)||this.lastRec;if(u)new Audio(u).play().catch(()=>{});},
 moveSpeak(d){this.stopRecording();const S=this.spk;S.i=(S.i+d+S.list.length)%S.list.length;S.result=null;this.renderSpeak();},

 /* ---------- MODE 5: Scramble ---------- */
 initScramble(){const s=this.getCurrentSet();this.sc={list:shuffle(s.cards),i:0};this.setupScramble();},
 setupScramble(){const z=this.sc,c=z.list[z.i];const target=c.term.replace(/\s+/g,'').toUpperCase();let pool=shuffle(target.split('').map((ch,i)=>({id:i,ch,used:false})));if(pool.map(p=>p.ch).join('')===target&&target.length>1)pool=pool.reverse();Object.assign(z,{target,pool,picked:[],graded:false,state:null});this.renderScramble();},
 renderScramble(){
  const z=this.sc,c=z.list[z.i];
  $('mode-body').innerHTML=`<div class="max-w-2xl mx-auto"><div class="card p-5 sm:p-7 space-y-5">
   <div class="flex justify-between text-xs font-semibold"><span class="text-brand-600">Sắp xếp chữ cái thành từ đúng</span><span>${z.i+1}/${z.list.length}</span></div>
   <div class="rounded-xl bg-brand-500/5 border border-brand-500/20 p-4 text-center space-y-1.5">${c.pos?`<span class="chip ${posColor(c.pos)}">${esc(c.pos)}</span>`:''}<p class="text-lg sm:text-xl font-bold">${esc(plainDef(c.definition))}</p>${c.note?`<p class="text-xs italic text-slate-500">${esc(blankTerm(c.note,c.term))}</p>`:''}</div>
   <div class="min-h-[64px] p-3 rounded-2xl border-2 border-dashed ${z.state==='ok'?'border-emerald-500 bg-emerald-500/5':z.state==='bad'?'border-rose-400 bg-rose-500/5':'border-slate-300 dark:border-ink-line'} flex flex-wrap justify-center gap-1.5">${z.picked.map((p,i)=>`<button type="button" data-act="unpick-sc" data-idx="${i}" class="w-10 h-11 rounded-xl bg-brand-600 text-white font-bold">${esc(p.ch)}</button>`).join('')||'<span class="text-sm text-slate-400 self-center">Chạm chữ cái bên dưới</span>'}</div>
   <div class="flex flex-wrap justify-center gap-1.5">${z.pool.map(p=>`<button type="button" data-act="pick-sc" data-idx="${p.id}" ${p.used?'disabled':''} class="w-10 h-11 rounded-xl font-bold border-2 ${p.used?'opacity-20 border-slate-300':'border-slate-300 dark:border-ink-line bg-white dark:bg-ink-card hover:border-brand-500'}">${esc(p.ch)}</button>`).join('')}</div>
   <div class="flex flex-wrap justify-between gap-2"><div class="flex gap-2"><button class="btn-soft" onclick="app.resetSc()"><i class="fa-solid fa-eraser"></i>Xếp lại</button><button class="btn-soft" onclick="app.playCardAudio(app.sc.list[app.sc.i])"><i class="fa-solid fa-volume-high"></i>Nghe</button></div>${z.state==='ok'?`<button class="btn-primary" onclick="app.nextSc()">Từ tiếp <i class="fa-solid fa-arrow-right"></i></button>`:`<button class="btn-soft" onclick="app.revealSc()">Xem đáp án</button>`}</div>
   ${z.state==='ok'?`<p class="text-center font-semibold text-emerald-600"><i class="fa-solid fa-circle-check"></i> Chính xác: ${esc(c.term)} <span class="ipa font-normal text-slate-500">${esc(c.ipaUK)}</span></p>`:z.state==='bad'?'<p class="text-center font-semibold text-rose-500">Chưa đúng — chạm chữ để bỏ ra và xếp lại.</p>':''}
  </div></div>`;
 },
 pickSc(id){const z=this.sc;const p=z.pool.find(x=>x.id===id);if(!p||p.used||z.state==='ok')return;p.used=true;z.picked.push(p);this.playSound('flip');
  if(z.picked.length===z.target.length){const ok=z.picked.map(x=>x.ch).join('')===z.target;z.state=ok?'ok':'bad';if(!z.graded){this.grade(z.list[z.i],ok);z.graded=true;}this.playSound(ok?'correct':'wrong');if(ok)this.playCardAudio(z.list[z.i]);}
  this.renderScramble();},
 unpickSc(i){const z=this.sc;if(z.state==='ok')return;const p=z.picked.splice(i,1)[0];if(p)p.used=false;z.state=null;this.renderScramble();},
 resetSc(){const z=this.sc;if(z.state==='ok')return;z.pool.forEach(p=>p.used=false);z.picked=[];z.state=null;this.renderScramble();},
 revealSc(){const z=this.sc;if(!z.graded){this.grade(z.list[z.i],false);z.graded=true;}z.pool.forEach(p=>p.used=true);z.picked=z.target.split('').map((ch,i)=>({id:-i-1,ch}));z.state='ok';this.renderScramble();},
 nextSc(){const z=this.sc;z.i=(z.i+1)%z.list.length;this.setupScramble();},

 /* ---------- MODE 6: Match ---------- */
 initMatch(){
  this.stopMatchTimer();const s=this.getCurrentSet();const n=Math.min(6,s.cards.length);const chosen=shuffle(s.cards).slice(0,n);const tiles=[];
  chosen.forEach(c=>{tiles.push({uid:'t-'+c.id,pair:c.id,type:'t',text:c.term});tiles.push({uid:'d-'+c.id,pair:c.id,type:'d',text:plainDef(c.definition)});});
  this.mt={tiles:shuffle(tiles),sel:null,lock:false,left:n,start:performance.now(),timer:null,missed:new Set()};
  $('mode-body').innerHTML=`<div class="space-y-4"><div class="card p-3 flex items-center justify-between gap-3"><div class="flex gap-5"><div><p class="text-[11px] uppercase text-slate-400 font-semibold">Thời gian</p><p id="mt-time" class="text-xl font-extrabold font-mono text-brand-600">0.0s</p></div><div><p class="text-[11px] uppercase text-slate-400 font-semibold">Kỷ lục</p><p class="text-xl font-extrabold font-mono text-amber-500">${s.bestMatchTime?s.bestMatchTime.toFixed(1)+'s':'--'}</p></div></div><button type="button" class="btn-primary" onclick="app.initMatch()"><i class="fa-solid fa-rotate-right"></i>Ván mới</button></div>
   <div id="mt-board" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">${this.mt.tiles.map(t=>`<button type="button" id="mt-${esc(t.uid)}" data-act="click-tile" data-id="${esc(t.uid)}" class="mt-tile min-h-[92px] p-3 rounded-2xl border-2 border-slate-200 dark:border-ink-line bg-white dark:bg-ink-card text-sm font-semibold transition ${t.type==='t'?'text-brand-700 dark:text-brand-300':''}"><span class="line-clamp-4">${esc(t.text)}</span></button>`).join('')}</div></div>`;
  this.mt.timer=setInterval(()=>{const e=$('mt-time');if(e)e.textContent=((performance.now()-this.mt.start)/1000).toFixed(1)+'s';},100);
 },
 stopMatchTimer(){if(this.mt&&this.mt.timer){clearInterval(this.mt.timer);this.mt.timer=null;}},
 tileCls(el,state){const base='mt-tile min-h-[92px] p-3 rounded-2xl border-2 text-sm font-semibold transition ';el.className=base+({sel:'border-brand-500 bg-brand-500/10',ok:'border-emerald-500 bg-emerald-500/15 animate-pop',bad:'border-rose-500 bg-rose-500/10 animate-shake',idle:'border-slate-200 dark:border-ink-line bg-white dark:bg-ink-card'}[state]);},
 clickTile(uid){
  const M=this.mt;if(!M||M.lock)return;const t=M.tiles.find(x=>x.uid===uid);if(!t||t.done)return;const el=$('mt-'+uid);
  if(M.sel&&M.sel.uid===uid){M.sel=null;this.tileCls(el,'idle');return;}
  if(!M.sel){M.sel=t;this.tileCls(el,'sel');this.playSound('flip');if(t.type==='t')this.tts(t.text);return;}
  const f=M.sel,fe=$('mt-'+f.uid);M.sel=null;
  const findPairCard=pairId=>this.findCard(pairId)||(this.reviewSet&&this.reviewSet.cards.find(x=>x.id===pairId));
  if(f.pair===t.pair&&f.type!==t.type){
   f.done=t.done=true;M.left--;this.tileCls(fe,'ok');this.tileCls(el,'ok');this.playSound('correct');
   const card=findPairCard(t.pair);if(card)this.grade(card,true);else this.logActivity(true);
   if(!M.left)this.finishMatch();
  }else{
   M.lock=true;this.tileCls(fe,'bad');this.tileCls(el,'bad');this.playSound('wrong');
   const cardF=findPairCard(f.pair);
   if(cardF&&!M.missed.has(f.pair)){M.missed.add(f.pair);this.grade(cardF,false);}else this.logActivity(false);
   setTimeout(()=>{this.tileCls(fe,'idle');this.tileCls(el,'idle');M.lock=false;},450);
  }
 },
 finishMatch(){
  this.stopMatchTimer();const time=(performance.now()-this.mt.start)/1000;const s=this.getCurrentSet();let rec=false;if(!s.bestMatchTime||time<s.bestMatchTime){s.bestMatchTime=time;rec=true;this.save();}
  setTimeout(()=>{this.playSound('win');$('mt-board').outerHTML=`<div class="card p-8 text-center space-y-3 max-w-md mx-auto"><h3 class="text-2xl font-bold">Hoàn thành trong ${time.toFixed(1)}s</h3><p class="text-slate-500">Kỷ lục: ${s.bestMatchTime.toFixed(1)}s</p>${rec?'<p class="font-semibold text-emerald-600">Kỷ lục mới!</p>':''}<button class="btn-primary" onclick="app.initMatch()">Chơi lại</button></div>`;},350);
 },

 /* ---------- MODE 7: List ---------- */
 renderList(){
  const s=this.getCurrentSet();
  $('mode-body').innerHTML=`<div class="space-y-3">${s.cards.map((c,i)=>`<div class="card p-4 grid md:grid-cols-12 gap-3">
   <div class="md:col-span-4 space-y-2"><div class="flex items-center gap-2 flex-wrap"><span class="text-xs text-slate-400">${i+1}.</span><h4 class="font-bold text-lg">${esc(c.term)}</h4>${c.pos?`<span class="chip ${posColor(c.pos)}">${esc(c.pos)}</span>`:''}${this.stateChip(c)}</div>${this.ipaRowHtml(c,false)}
    <div class="flex items-center gap-2 text-[11px] text-slate-500"><span>Độ chắc</span><div class="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-white/5"><div class="h-full rounded-full bg-brand-500" style="width:${strength(c)*100}%"></div></div>${c.pron.tries?`<span><i class="fa-solid fa-microphone"></i> ${c.pron.best}</span>`:''}</div></div>
   <div class="md:col-span-8 md:border-l md:pl-4 border-slate-100 dark:border-ink-line space-y-2.5 text-sm">${this.wordDetailHtml(c)}</div></div>`).join('')}</div>`;
 },

 /* ---------- Stats ---------- */
 renderStats(){
  const all=this.allCards(),seen=all.filter(c=>c.srs.seen),due=all.filter(isDue);
  const st={new:0,learning:0,familiar:0,mastered:0};all.forEach(c=>st[cardState(c)]++);
  const avgStr=seen.length?Math.round(seen.reduce((a,c)=>a+strength(c),0)/seen.length*100):0;
  const pronCards=all.filter(c=>c.pron.tries>0),avgPron=pronCards.length?Math.round(pronCards.reduce((a,c)=>a+c.pron.best,0)/pronCards.length):0;
  const days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=dayKey(d);const x=this.dayStat(k);days.push({label:`${d.getDate()}/${d.getMonth()+1}`,ok:x.ok||0,bad:x.bad||0,pron:x.pron||0});}
  const up=[];for(let i=0;i<7;i++){const s0=new Date();s0.setHours(0,0,0,0);s0.setDate(s0.getDate()+i);const e=s0.getTime()+DAY;up.push({label:i===0?'Nay':`${s0.getDate()}/${s0.getMonth()+1}`,v:seen.filter(c=>i===0?c.srs.due<e:(c.srs.due>=s0.getTime()&&c.srs.due<e)).length});}
  const levels=[...PRESET_LEVELS.map(l=>l.code),'mine'].map(code=>{const cs=[];const ids=new Set();this.sets.filter(s=>code==='mine'?!s.preset:s.level===code).forEach(s=>s.cards.forEach(c=>{if(!ids.has(c.id)){ids.add(c.id);cs.push(c);}}));return{code,n:cs.length,learned:cs.filter(c=>c.srs.seen).length,pct:cs.length?Math.round(cs.reduce((a,c)=>a+strength(c),0)/cs.length*100):0};}).filter(l=>l.n);
  const weak=seen.filter(c=>c.srs.wrong>0||c.srs.box<=2).sort((a,b)=>(b.srs.wrong-b.srs.right*.5)-(a.srs.wrong-a.srs.right*.5)||a.srs.box-b.srs.box).slice(0,8);
  const badPron=pronCards.filter(c=>c.pron.best<75).sort((a,b)=>a.pron.best-b.pron.best).slice(0,6);
  const kpi=(icon,color,label,val,sub)=>`<div class="card p-4"><div class="flex items-center gap-2 text-xs font-semibold text-slate-500"><i class="fa-solid ${icon} ${color}"></i>${label}</div><p class="text-2xl font-extrabold mt-1">${val}</p><p class="text-[11px] text-slate-400">${sub}</p></div>`;
  const total=all.length||1;const C=2*Math.PI*38;let off=0;
  const arcs=['mastered','familiar','learning','new'].map(k=>{const len=st[k]/total*C;const s=`<circle cx="50" cy="50" r="38" fill="none" stroke="${STATE_META[k].color}" stroke-width="14" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`;off+=len;return s;}).join('');
  const maxDay=Math.max(1,...days.map(d=>d.ok+d.bad)),maxUp=Math.max(1,...up.map(u=>u.v)),H=120;
  $('view-stats').innerHTML=`<div class="space-y-5">
   <div><h1 class="text-xl sm:text-2xl font-bold">Thống kê học tập</h1><p class="text-sm text-slate-500">${this.user?`Đồng bộ với tài khoản ${esc(this.user.email||'')} — gộp từ mọi thiết bị`:'Dữ liệu lưu trên thiết bị này'} · ${this.streak()} ngày học liên tiếp</p></div>
   <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
    ${kpi('fa-book','text-brand-500','Đã học',seen.length,`/ ${all.length} từ trong thư viện`)}
    ${kpi('fa-rotate','text-amber-500','Cần ôn hôm nay',due.length,'theo lịch lặp lại ngắt quãng')}
    ${kpi('fa-medal','text-emerald-500','Thành thạo',st.mastered,'đúng liên tiếp 5 lần')}
    ${kpi('fa-dumbbell','text-sky-500','Độ chắc kiến thức',avgStr+'%','trung bình các từ đã học')}
    ${kpi('fa-microphone','text-rose-500','Điểm phát âm',pronCards.length?avgPron:'—',`${pronCards.length} từ đã luyện nói`)}
   </div>
   ${due.length?`<button onclick="app.startReview()" class="btn-primary w-full sm:w-auto"><i class="fa-solid fa-rotate"></i>Ôn ${due.length} từ đến hạn</button>`:''}
   <div class="grid lg:grid-cols-2 gap-4">
    <div class="card p-4 sm:p-5"><div class="flex justify-between items-center mb-3"><h3 class="font-semibold">Hoạt động 14 ngày</h3><div class="flex gap-3 text-[11px] text-slate-500"><span><span class="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-500 mr-1"></span>Đúng</span><span><span class="inline-block w-2.5 h-2.5 rounded-sm bg-rose-400 mr-1"></span>Sai</span></div></div>
     <div class="flex items-end gap-1" style="height:${H+16}px">${days.map(d=>{const t=d.ok+d.bad;const h=t/maxDay*H;return`<div class="flex-1 flex flex-col items-center justify-end h-full" title="${d.label}: ${d.ok} đúng, ${d.bad} sai, ${d.pron} lượt nói"><span class="text-[9px] text-slate-400">${t||''}</span><div class="w-full max-w-[20px] rounded-t-md overflow-hidden flex flex-col-reverse" style="height:${h}px"><div style="height:${t?d.ok/t*100:0}%" class="bg-emerald-500"></div><div style="height:${t?d.bad/t*100:0}%" class="bg-rose-400"></div></div></div>`;}).join('')}</div>
     <div class="flex gap-1 mt-1">${days.map((d,i)=>`<span class="flex-1 text-center text-[9px] text-slate-400">${i%2?'':d.label}</span>`).join('')}</div></div>
    <div class="card p-4 sm:p-5"><h3 class="font-semibold mb-3">Mức độ ghi nhớ</h3><div class="flex items-center gap-6"><svg viewBox="0 0 100 100" class="w-36 h-36 shrink-0"><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" class="text-slate-100 dark:text-white/5" stroke-width="14"/>${arcs}<text x="50" y="47" text-anchor="middle" font-size="16" font-weight="800" fill="currentColor">${all.length?Math.round(st.mastered/total*100):0}%</text><text x="50" y="62" text-anchor="middle" font-size="7" fill="#9b9485">thành thạo</text></svg>
     <div class="space-y-2 text-sm flex-1">${['mastered','familiar','learning','new'].map(k=>`<div class="flex items-center justify-between gap-2"><span><span class="inline-block w-2.5 h-2.5 rounded-full mr-2" style="background:${STATE_META[k].color}"></span>${STATE_META[k].label}</span><b>${st[k]}</b></div>`).join('')}<p class="text-[11px] text-slate-400 pt-1">Đang học: ôn đúng 1–2 lần · Đang nhớ: 3–4 lần · Thành thạo: 5 lần liên tiếp</p></div></div></div>
    <div class="card p-4 sm:p-5"><h3 class="font-semibold mb-3">Lịch ôn 7 ngày tới</h3><div class="flex items-end gap-2" style="height:${H+16}px">${up.map(u=>`<div class="flex-1 flex flex-col items-center justify-end h-full"><span class="text-[10px] text-slate-500">${u.v||''}</span><div class="w-full max-w-[28px] rounded-t-md ${u.label==='Nay'?'bg-amber-500':'bg-brand-400'}" style="height:${u.v/maxUp*H}px"></div></div>`).join('')}</div><div class="flex gap-2 mt-1">${up.map(u=>`<span class="flex-1 text-center text-[10px] text-slate-400">${u.label}</span>`).join('')}</div></div>
    <div class="card p-4 sm:p-5"><h3 class="font-semibold mb-3">Độ chắc theo trình độ</h3><div class="space-y-3">${levels.map(l=>`<div><div class="flex justify-between text-xs mb-1"><span class="flex items-center gap-1.5">${l.code==='mine'?'<span class="chip bg-slate-500 text-white">Của tôi</span>':levelChip(l.code)}<span class="text-slate-500">${l.learned}/${l.n} từ đã học</span></span><b>${l.pct}%</b></div><div class="h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden"><div class="h-full rounded-full ${LEVEL_COLOR[l.code]||'bg-slate-500'}" style="width:${l.pct}%"></div></div></div>`).join('')}</div></div>
   </div>
   <div class="grid lg:grid-cols-2 gap-4">
    <div class="card p-4 sm:p-5"><div class="flex justify-between items-center mb-3"><h3 class="font-semibold">Từ hay sai nhất</h3>${weak.length?`<button type="button" class="btn-soft text-xs py-1.5" data-act="review-ids" data-ids="${esc(JSON.stringify(weak.map(c=>c.id)))}">Ôn các từ này</button>`:''}</div>${weak.length?`<div class="divide-y divide-slate-100 dark:divide-ink-line">${weak.map(c=>`<div class="py-2 flex items-center gap-3 text-sm"><button type="button" class="btn-icon w-8 h-8" aria-label="Nghe từ ${esc(c.term)}" data-act="say" data-id="${esc(c.id)}"><i class="fa-solid fa-volume-high text-xs"></i></button><div class="flex-1 min-w-0"><b>${esc(c.term)}</b> <span class="text-slate-500 truncate">— ${esc(plainDef(c.definition))}</span></div><span class="text-xs text-rose-500 shrink-0">✗ ${c.srs.wrong}</span></div>`).join('')}</div>`:'<p class="text-sm text-slate-500">Chưa có dữ liệu — hãy chơi vài lượt Đoán từ / Đục lỗ.</p>'}</div>
    <div class="card p-4 sm:p-5"><h3 class="font-semibold mb-3">Từ cần luyện phát âm</h3>${badPron.length?`<div class="divide-y divide-slate-100 dark:divide-ink-line">${badPron.map(c=>`<div class="py-2 flex items-center gap-3 text-sm"><button type="button" class="btn-icon w-8 h-8" aria-label="Nghe từ ${esc(c.term)}" data-act="say" data-id="${esc(c.id)}"><i class="fa-solid fa-volume-high text-xs"></i></button><div class="flex-1"><b>${esc(c.term)}</b> <span class="ipa text-slate-500">${esc(c.ipaUK)}</span></div><span class="text-xs font-semibold ${c.pron.best>=50?'text-amber-500':'text-rose-500'}">${c.pron.best} điểm</span></div>`).join('')}</div>`:`<p class="text-sm text-slate-500">${pronCards.length?'Tuyệt vời, các từ đã luyện đều ≥ 75 điểm!':'Chưa luyện phát âm — mở một bộ từ và chọn tab <b>Phát âm AI</b>.'}</p>`}</div>
   </div>
   ${this.phonemeNotebookHtml()}
  </div>`;
 },
 phonemeNotebookHtml(){
  const top=topWeakPhonemes(this.data.prefs.weakPhonemes,6);
  if(!top.length){
   return`<div class="card p-4 sm:p-5 space-y-2"><div class="flex items-center justify-between gap-2"><h3 class="font-semibold">Sổ lỗi phát âm cá nhân</h3><span class="chip bg-slate-500/10 text-slate-500">Tự động ghi nhận</span></div><p class="text-sm text-slate-500">Khi bạn luyện đọc ở tab <b>Phát âm AI</b>, các âm vị hay đọc sai (như <span class="ipa">/θ/</span>, <span class="ipa">/ð/</span>, <span class="ipa">/ʃ/</span>, âm cuối) sẽ được tổng hợp tại đây để luyện riêng chỉ với 1 lần chạm.</p></div>`;
  }
  return`<div class="card p-4 sm:p-5 space-y-3">
   <div class="flex flex-wrap items-center justify-between gap-2">
    <div><h3 class="font-semibold">Sổ lỗi phát âm cá nhân</h3><p class="text-xs text-slate-500">Các âm vị hay nhầm nhất từ lịch sử luyện nói của bạn</p></div>
    <button type="button" class="btn-primary text-xs py-1.5" data-act="practice-weak-phonemes"><i class="fa-solid fa-microphone"></i>Luyện từ chứa âm yếu</button>
   </div>
   <div class="flex flex-wrap gap-2">${top.map(p=>`<button type="button" class="ph-chip" data-act="practice-weak-phonemes" data-phoneme="${esc(p.phoneme)}" title="Bấm để luyện các từ chứa âm /${esc(p.phoneme)}/"><span class="ipa font-semibold text-brand-600">/${esc(p.phoneme)}/</span><span class="text-xs text-slate-500">${p.count} lần</span></button>`).join('')}</div>
   <div class="divide-y divide-slate-100 dark:divide-ink-line">${top.slice(0,4).map(p=>`<div class="py-2 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-sm"><span class="ipa font-semibold text-brand-600 w-12 shrink-0">/${esc(p.phoneme)}/</span><p class="flex-1 text-slate-600 dark:text-slate-300 text-xs sm:text-sm">${esc(p.tip)}${p.words.length?` <span class="text-slate-400">(${esc(p.words.slice(0,3).join(', '))})</span>`:''}</p></div>`).join('')}</div>
  </div>`;
 },
 practiceWeakPhonemes(single){
  const targets=single?[single]:topWeakPhonemes(this.data.prefs.weakPhonemes,4).map(x=>x.phoneme);
  if(!targets.length)return this.toast('Chưa có âm yếu nào được ghi nhận');
  const cards=cardsMatchingPhoneme(this.allCards(),targets,20);
  if(!cards.length)return this.toast(`Chưa tìm thấy từ chứa âm /${targets[0]}/ trong thư viện`);
  const label=single?`Luyện âm /${single}/`:`Luyện âm yếu (${targets.slice(0,3).map(p=>'/'+p+'/').join(' ')})`;
  this.startReview(cards.map(c=>c.id),'speak',label);
 },

 /* ---------- Guides ---------- */
 guideHtml(kind){
  const items=kind==='extract'?[
   'Tải file <b>PDF / Word (.docx)</b> có bảng 2 cột Anh – Việt, hoặc dán nội dung vào ô bên dưới (mỗi dòng một từ, ngăn cách bằng <kbd>|</kbd>, Tab hoặc dấu " - ").',
   'Nếu chỉ có <b>đoạn văn tiếng Anh</b>, bấm <b>Lấy từ khó trong đoạn văn</b> — app lọc các từ dài, ít gặp để bạn chọn.',
   'Bấm <b>Tra từ điển</b> để tự điền phiên âm UK/US, âm thanh và nghĩa còn thiếu.',
   'Từ đã có trong bộ được đánh dấu <b>“Đã có”</b> và mặc định bỏ qua — không lo trùng lặp.'
  ]:[
   '<b>Gõ 2–3 chữ cái đầu</b> → chọn từ trong danh sách gợi ý để tránh sai chính tả.',
   'Bấm <b>Tra từ điển</b>: app tự điền phiên âm UK/US, âm thanh giọng thật và nghĩa theo từng từ loại.',
   '<b>Chỉ giữ 1–3 nghĩa bạn thật sự cần</b> — chạm vào các nghĩa gợi ý để bật/tắt. Ít nghĩa = nhớ nhanh hơn.',
   'Thêm <b>một câu ví dụ có chứa đúng từ đó</b> (tốt nhất là câu tự đặt về cuộc sống của bạn) — game Đục lỗ dùng câu này.',
   'Điền <b>gia đình từ</b> (n / v / adj / adv) nếu muốn luyện dạng Word Form.',
   'Mỗi bộ nên có <b>8–15 từ cùng chủ đề</b>. Học xong, vào tab <b>Phát âm AI</b> để luyện nói và lưu điểm.'
  ];
  const seen=(this.data.prefs.guideSeen=this.data.prefs.guideSeen||{});const op=!seen[kind];seen[kind]=1;
  return`<details ${op?'open':''} class="rounded-2xl border border-brand-200 dark:border-brand-500/30 bg-brand-50/70 dark:bg-brand-500/10 p-4"><summary class="cursor-pointer font-semibold text-sm text-brand-700 dark:text-brand-300 flex items-center justify-between"><span><i class="fa-solid fa-lightbulb mr-1.5"></i>${kind==='extract'?'Cách nhập từ từ tài liệu':'Cách thêm từ mới hiệu quả'}</span><i class="fa-solid fa-chevron-down text-xs"></i></summary><ol class="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5">${items.map(i=>`<li>${i}</li>`).join('')}</ol></details>`;
 },

 /* ---------- Editor ---------- */
 openEditor(setId){
  const set=setId?this.sets.find(s=>s.id===setId):null;this.editingSetId=set?set.id:null;this.rowState={};
  $('modal-root').innerHTML=`<div class="modal-wrap" role="dialog" aria-modal="true" aria-label="${set?'Thêm hoặc sửa từ':'Tạo học phần mới'}"><div class="modal-box sm:max-w-4xl">
   <div class="modal-head"><div><h2 class="font-bold text-lg">${set?'Thêm / sửa từ':'Tạo học phần mới'}</h2><p class="text-xs text-slate-500">Tự tra phiên âm UK/US, âm thanh và nghĩa theo từ loại</p></div><button type="button" class="btn-icon" aria-label="Đóng hộp thoại" onclick="app.closeModal()"><i class="fa-solid fa-xmark"></i></button></div>
   <div class="modal-body space-y-5">
    ${this.guideHtml('editor')}
    <div class="grid sm:grid-cols-4 gap-3">
     <div class="sm:col-span-2"><label class="label">Tên học phần *</label><input id="ed-title" class="input font-semibold" value="${esc(set?set.title:'')}" placeholder="VD: Từ vựng chương 3 – Luật thương mại"></div>
     <div><label class="label">Nhóm</label><input id="ed-cat" class="input" value="${esc(set?set.category||'':'')}" placeholder="IELTS, TOEIC, Môn học…"></div>
     <div><label class="label">Trình độ</label><select id="ed-level" class="input">${['','A1','A2','B1','B2','C1','C2'].map(l=>`<option value="${l}" ${set&&set.level===l?'selected':''}>${l||'— Không —'}</option>`).join('')}</select></div>
     <div class="sm:col-span-4"><label class="label">Mô tả</label><input id="ed-desc" class="input" value="${esc(set?set.description||'':'')}" placeholder="Ghi chú ngắn về bộ từ"></div>
    </div>
    <details class="card p-3"><summary class="cursor-pointer text-sm font-semibold"><i class="fa-solid fa-bolt text-amber-500 mr-1"></i>Thêm nhanh nhiều từ cùng lúc</summary><div class="mt-3 space-y-2"><textarea id="ed-bulk" rows="3" class="input font-mono text-xs" placeholder="Mỗi dòng một từ, ví dụ:&#10;tariff&#10;arbitration&#10;breach"></textarea><button class="btn-soft text-xs" onclick="app.bulkAdd()"><i class="fa-solid fa-wand-magic-sparkles"></i>Thêm & tra từ điển tất cả</button></div></details>
    <div class="flex items-center justify-between"><h3 class="text-sm font-semibold">Danh sách từ (<span id="ed-count">0</span>)</h3><button class="btn-soft text-xs py-1.5" onclick="app.lookupAllRows()"><i class="fa-solid fa-book-open"></i>Tra từ điển các từ còn trống</button></div>
    <div id="ed-rows" class="space-y-3"></div>
    <button onclick="app.addRow()" class="w-full py-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-ink-line hover:border-brand-500 text-slate-500 hover:text-brand-600 font-semibold text-sm transition"><i class="fa-solid fa-plus mr-1"></i>Thêm từ</button>
   </div>
   <div class="modal-foot"><span id="ed-err" class="text-xs font-semibold text-rose-500"></span><div class="flex gap-2"><button class="btn-soft" onclick="app.closeModal()">Hủy</button><button class="btn-primary" onclick="app.saveEditor()"><i class="fa-solid fa-floppy-disk"></i>Lưu</button></div></div>
  </div></div>`;
  if(set)set.cards.forEach(c=>this.addRow(c));else{this.addRow();this.addRow();}
 },
 closeModal(){$('modal-root').innerHTML='';},
 rowEl(id){return document.querySelector(`.ed-row[data-id="${id}"]`);},
 addRow(c){
  c=c||{};const id=c.id||uid('c');const f=c.family||{};
  this.rowState[id]={en:c.en||'',audio:c.audio||{},variants:c.variants||[],lookup:null,chosen:null};
  const div=document.createElement('div');div.className='ed-row card p-3 sm:p-4 space-y-3';div.dataset.id=id;
  div.innerHTML=`<div class="flex items-center justify-between gap-2"><span class="ed-num text-xs font-bold text-brand-600">#</span><div class="flex items-center gap-1.5">
    <button type="button" class="btn-soft text-xs py-1.5" data-act="lookup-row" data-id="${esc(id)}"><i class="fa-solid fa-book-open"></i>Tra từ điển</button>
    <button type="button" class="btn-icon w-8 h-8" title="Nghe UK" aria-label="Nghe giọng UK" data-act="play-row" data-id="${esc(id)}" data-acc="uk"><span class="text-[10px] font-bold">UK</span></button>
    <button type="button" class="btn-icon w-8 h-8" title="Nghe US" aria-label="Nghe giọng US" data-act="play-row" data-id="${esc(id)}" data-acc="us"><span class="text-[10px] font-bold">US</span></button>
    <button type="button" class="btn-icon w-8 h-8 hover:!bg-rose-500" title="Xóa" aria-label="Xóa dòng từ" data-act="remove-row" data-id="${esc(id)}"><i class="fa-solid fa-trash-can text-xs"></i></button></div></div>
   <div class="grid grid-cols-2 sm:grid-cols-12 gap-2">
    <div class="col-span-2 sm:col-span-4 relative ac-wrap"><label class="label">Từ tiếng Anh</label><input class="input font-semibold f-term" value="${esc(c.term||'')}" placeholder="Gõ: he, re, co…" autocomplete="off" autocapitalize="off" spellcheck="false" data-term-row="${esc(id)}"><div id="ac-${esc(id)}" class="ac-drop hidden absolute left-0 right-0 top-full mt-1 z-40 bg-white dark:bg-ink-card border border-slate-200 dark:border-ink-line rounded-xl shadow-xl max-h-64 overflow-y-auto"></div></div>
    <div class="col-span-2 sm:col-span-2"><label class="label">Từ loại</label><input class="input f-pos" value="${esc(c.pos||'')}" placeholder="n, v, adj"></div>
    <div class="sm:col-span-3"><label class="label">IPA UK</label><input class="input ipa f-uk" value="${esc(c.ipaUK||'')}"></div>
    <div class="sm:col-span-3"><label class="label">IPA US</label><input class="input ipa f-us" value="${esc(c.ipaUS||'')}"></div>
    <div class="col-span-2 sm:col-span-12"><label class="label">Nghĩa tiếng Việt — dạng [n] nghĩa 1, nghĩa 2; [v] …</label><input class="input f-def" value="${esc(c.definition||'')}"></div>
    <div class="col-span-2 sm:col-span-12"><label class="label">Câu ví dụ (có chứa từ)</label><input class="input f-note" value="${esc(c.note||'')}"></div>
    ${[['n','Danh từ'],['v','Động từ'],['adj','Tính từ'],['adv','Trạng từ']].map(([k,l])=>`<div class="sm:col-span-3"><input class="input text-xs f-fam-${k}" value="${esc(f[k]||'')}" placeholder="${l} (${k})"></div>`).join('')}
   </div><div id="pn-${id}" class="hidden"></div>`;
  $('ed-rows').appendChild(div);this.renumberRows();return id;
 },
 removeRow(id){const r=this.rowEl(id);if(r)r.remove();delete this.rowState[id];this.renumberRows();},
 renumberRows(){const rows=document.querySelectorAll('#ed-rows .ed-row');rows.forEach((r,i)=>r.querySelector('.ed-num').textContent='#'+(i+1));const c=$('ed-count');if(c)c.textContent=rows.length;},
 onTermInput(inp,id){
  const p=inp.value.trim().toLowerCase();const drop=$('ac-'+id);if(!drop)return;if(!p){drop.classList.add('hidden');return;}
  const local=[...LOCAL_INDEX.values()].filter(w=>w.term.toLowerCase().startsWith(p)).slice(0,6).map(w=>({term:w.term,hint:plainDef(w.definition),pos:w.pos}));
  this.renderAc(drop,id,local,p);
  clearTimeout(this.acTimers[id]);this.acTimers[id]=setTimeout(async()=>{try{const r=await fetchT(`https://api.datamuse.com/sug?s=${encodeURIComponent(p)}&max=8`,4000);if(!r.ok)return;const js=await r.json();const merged=[...local];js.forEach(d=>{if(/^[a-z][a-z' -]*$/i.test(d.word)&&!merged.some(m=>m.term.toLowerCase()===d.word.toLowerCase()))merged.push({term:d.word,hint:'Chọn để tra từ điển',pos:''});});if(inp.value.trim().toLowerCase()===p)this.renderAc(drop,id,merged.slice(0,9),p);}catch(e){}},200);
 },
 renderAc(drop,id,items,p){if(!items.length){drop.classList.add('hidden');return;}drop.classList.remove('hidden');drop.innerHTML=items.map(it=>`<button type="button" data-act="pick-ac" data-id="${esc(id)}" data-term="${esc(it.term)}" class="w-full px-3 py-2 text-left hover:bg-brand-50 dark:hover:bg-white/5 flex items-center justify-between gap-2"><div class="min-w-0"><span class="font-semibold text-sm"><span class="text-brand-600 underline">${esc(it.term.slice(0,p.length))}</span>${esc(it.term.slice(p.length))}</span>${it.pos?` <span class="chip ${posColor(it.pos)}">${esc(it.pos)}</span>`:''}<p class="text-[11px] text-slate-400 truncate">${esc(it.hint)}</p></div><i class="fa-solid fa-arrow-right text-xs text-brand-500"></i></button>`).join('');},
 pickAc(id,term){const r=this.rowEl(id);if(!r)return;r.querySelector('.f-term').value=term;const d=$('ac-'+id);if(d)d.classList.add('hidden');this.lookupRow(id);},
 async lookupRow(id,quiet){
  const r=this.rowEl(id);if(!r)return;const term=r.querySelector('.f-term').value.trim();if(!term){if(!quiet)this.toast('Nhập từ tiếng Anh trước đã','error');return;}
  const pn=$('pn-'+id);pn.classList.remove('hidden');pn.innerHTML=`<p class="text-xs text-brand-600"><i class="fa-solid fa-spinner fa-spin mr-1"></i>Đang tra từ điển “${esc(term)}”…</p>`;
  const res=await lookupWord(term);const st=this.rowState[id]||(this.rowState[id]={});
  st.lookup=res;st.chosen={};res.groups.forEach(g=>{st.chosen[g.pos]=new Set(g.vi.slice(0,3));});
  if(res.audio&&(res.audio.uk||res.audio.us||res.audio.any||res.audio.checked))st.audio=res.audio;
  if(res.variants&&res.variants.length)st.variants=res.variants;
  st.en=enFromLookup(res)||st.en;
  const set=(cls,val,force)=>{const el=r.querySelector(cls);if(val&&(force||!el.value.trim()))el.value=val;};
  set('.f-pos',posFromLookup(res),true);set('.f-uk',res.ipaUK,true);set('.f-us',res.ipaUS,true);
  set('.f-def',defFromLookup(res,st.chosen),true);set('.f-note',res.example,false);
  if(res.family)['n','v','adj','adv'].forEach(k=>set('.f-fam-'+k,res.family[k],false));
  this.renderPanel(id);
 },
 renderPanel(id){
  const st=this.rowState[id],res=st&&st.lookup,pn=$('pn-'+id);if(!res||!pn)return;
  const links=`<div class="flex gap-4 text-xs"><a href="${esc(safeHttpUrl(cambridgeUrl(res.term)))}" target="_blank" rel="noopener noreferrer" class="text-brand-600 hover:underline">Kiểm tra trên Cambridge ↗</a><a href="${esc(safeHttpUrl(oxfordUrl(res.term)))}" target="_blank" rel="noopener noreferrer" class="text-brand-600 hover:underline">Oxford ↗</a></div>`;
  if(!res.groups.length&&!res.ipaUK){pn.innerHTML=`<div class="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 space-y-1.5"><p>Không tìm thấy “${esc(res.term)}” (kiểm tra chính tả hoặc kết nối mạng). Bạn có thể tự nhập nghĩa.</p>${links}</div>`;return;}
  pn.innerHTML=`<div class="rounded-xl bg-slate-50 dark:bg-white/5 p-3 space-y-2.5 text-sm">
   <div class="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500"><span><i class="fa-solid fa-circle-check text-emerald-500 mr-1"></i>${esc(res.source.join(' + ')||'—')}</span><span>Chạm vào nghĩa để bật / tắt</span></div>
   ${res.groups.map((g,gi)=>`<div class="space-y-1.5"><div class="flex items-center gap-2 min-w-0"><span class="chip ${posColor(g.pos)}">${esc(g.pos||'?')}${POS_LABEL[g.pos]?' · '+POS_LABEL[g.pos]:''}</span>${g.en[0]?`<span class="text-xs text-slate-500 truncate" title="${esc(g.en[0].def)}">${esc(g.en[0].def)}</span>`:''}</div>
    ${g.vi.length?`<div class="flex flex-wrap gap-1.5">${g.vi.map((v,vi)=>{const on=st.chosen[g.pos]&&st.chosen[g.pos].has(v);return`<button type="button" data-act="toggle-sense" data-id="${esc(id)}" data-gi="${gi}" data-vi="${vi}" class="px-2 py-1 rounded-lg text-xs border transition ${on?'bg-brand-600 text-white border-brand-600':'border-slate-300 dark:border-ink-line hover:border-brand-400'}">${esc(v)}</button>`;}).join('')}</div>`:''}</div>`).join('')}
   ${links}</div>`;
 },
 toggleSense(id,gi,vi){const st=this.rowState[id],g=st.lookup.groups[gi],v=g.vi[vi];const s=st.chosen[g.pos]||(st.chosen[g.pos]=new Set());s.has(v)?s.delete(v):s.add(v);const r=this.rowEl(id);r.querySelector('.f-def').value=defFromLookup(st.lookup,st.chosen);this.renderPanel(id);},
 async playRow(id,acc){const r=this.rowEl(id);if(!r)return;const term=r.querySelector('.f-term').value.trim();if(!term)return;const a=(this.rowState[id]||{}).audio||{};const url=a[acc]||(!a.uk&&!a.us?a.any:'');if(url){try{await new Audio(url).play();return;}catch(e){}}this.tts(term,acc);},
 async lookupAllRows(){const ids=[...document.querySelectorAll('#ed-rows .ed-row')].filter(r=>r.querySelector('.f-term').value.trim()&&!r.querySelector('.f-def').value.trim()).map(r=>r.dataset.id);if(!ids.length)return this.toast('Không có từ nào còn trống nghĩa');for(const id of ids)await this.lookupRow(id,true);this.toast(`Đã tra ${ids.length} từ`,'success');},
 async bulkAdd(){const t=$('ed-bulk').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!t.length)return;document.querySelectorAll('#ed-rows .ed-row').forEach(r=>{if(!r.querySelector('.f-term').value.trim())this.removeRow(r.dataset.id);});const ids=t.map(term=>{const id=this.addRow({term});return id;});$('ed-bulk').value='';for(const id of ids)await this.lookupRow(id,true);this.toast(`Đã thêm ${ids.length} từ`,'success');},
 saveEditor(){
  const title=$('ed-title').value.trim(),err=$('ed-err');if(!title){err.textContent='Hãy nhập tên học phần';return;}
  const set=this.editingSetId?this.sets.find(s=>s.id===this.editingSetId):null;const old=new Map(set?set.cards.map(c=>[c.id,c]):[]);const cards=[];
  document.querySelectorAll('#ed-rows .ed-row').forEach(r=>{const id=r.dataset.id,st=this.rowState[id]||{},v=k=>r.querySelector(k).value.trim();const term=v('.f-term'),def=v('.f-def');if(!term||!def)return;const o=old.get(id)||{};
   const changedTerm=o.term&&o.term.toLowerCase()!==term.toLowerCase();
   cards.push(normalizeCard({...o,id,term,pos:v('.f-pos'),ipaUK:v('.f-uk'),ipaUS:v('.f-us')||v('.f-uk'),definition:def,note:v('.f-note'),en:st.en||'',audio:changedTerm&&!st.lookup?{}:(st.audio||{}),variants:st.variants||[],family:{n:v('.f-fam-n'),v:v('.f-fam-v'),adj:v('.f-fam-adj'),adv:v('.f-fam-adv')}}));});
  if(cards.length<1){err.textContent='Cần ít nhất 1 từ có đủ từ tiếng Anh và nghĩa';return;}
  const meta={title,category:$('ed-cat').value.trim()||'Của tôi',level:$('ed-level').value,description:$('ed-desc').value.trim()};if($('ed-folder')&&(!set||!set.preset))meta.folder=$('ed-folder').value.trim();
  let id;if(set){Object.assign(set,meta,{cards,updatedAt:Date.now()});if(set.preset)set.edited=true;id=set.id;}else{id=uid('set');this.sets.unshift({id,preset:false,type:'topic',bestMatchTime:null,...meta,cards,updatedAt:Date.now()});}
  this.persist();this.closeModal();this.toast('Đã lưu học phần','success');this.currentSetId=id;this.mode='flashcards';this.go('study');
 },

 /* ---------- Extractor ---------- */
 openExtractor(defId){
  this.extracted=[];const target=defId||(this.currentSetId!=='__review__'?this.currentSetId:null);
  $('modal-root').innerHTML=`<div class="modal-wrap" role="dialog" aria-modal="true" aria-label="Nhập từ vựng từ PDF hoặc Word"><div class="modal-box sm:max-w-5xl">
   <div class="modal-head"><div><h2 class="font-bold text-lg">Nhập từ vựng từ PDF / Word</h2><p class="text-xs text-slate-500">Nhận diện cột Anh – Việt, lọc trùng, tự tra phiên âm & nghĩa</p></div><button type="button" class="btn-icon" aria-label="Đóng hộp thoại" onclick="app.closeModal()"><i class="fa-solid fa-xmark"></i></button></div>
   <div class="modal-body space-y-5">${this.guideHtml('extract')}
    <div class="grid md:grid-cols-2 gap-3">
     <div><label class="label">Đưa từ vào học phần</label><select id="ex-target" class="input" onchange="app.exTargetChange()">${this.sets.map(s=>`<option value="${s.id}" ${s.id===target?'selected':''}>${esc(s.title)} (${s.cards.length})</option>`).join('')}<option value="__NEW__" ${target?'':'selected'}>+ Tạo học phần mới</option></select><input id="ex-newname" class="input mt-2 ${target?'hidden':''}" placeholder="Tên học phần mới"></div>
     <div><label class="label">Từ đã có trong bộ</label><select id="ex-policy" class="input" onchange="app.recheckDup()"><option value="skip">Bỏ qua — chỉ thêm từ mới (khuyên dùng)</option><option value="update">Cập nhật nghĩa mới cho từ đã có</option></select></div>
    </div>
    <div class="grid lg:grid-cols-12 gap-3">
     <div class="lg:col-span-4 rounded-2xl border-2 border-dashed border-brand-300 dark:border-brand-500/40 p-5 text-center space-y-3 flex flex-col justify-center">
      <i class="fa-solid fa-file-arrow-up text-3xl text-brand-500"></i><p class="text-sm font-semibold">PDF, Word (.docx), .txt, .csv</p>
      <input type="file" id="ex-file" accept=".pdf,.docx,.txt,.csv" class="hidden" onchange="app.handleUpload(event)">
      <button class="btn-primary mx-auto" onclick="$('ex-file').click()"><i class="fa-solid fa-folder-open"></i>Chọn file</button>
      <button class="text-xs text-brand-600 hover:underline" onclick="app.loadSample()">Thử với bảng mẫu</button><p id="ex-status" class="text-xs text-emerald-600"></p>
     </div>
     <div class="lg:col-span-8 space-y-2"><textarea id="ex-raw" rows="6" class="input font-mono text-xs" placeholder="Dán bảng từ Word/Excel/PDF, ví dụ:&#10;meticulous | tỉ mỉ, kỹ lưỡng | adj&#10;Resilient - kiên cường&#10;…hoặc dán cả đoạn văn tiếng Anh"></textarea>
      <div class="flex flex-wrap gap-2 justify-end"><button class="btn-soft text-xs" onclick="app.parseRaw()"><i class="fa-solid fa-table"></i>Phân tích bảng</button><button class="btn-soft text-xs" onclick="app.extractParagraph()"><i class="fa-solid fa-highlighter"></i>Lấy từ khó trong đoạn văn</button><button id="ex-lookup-btn" class="btn-primary text-xs" onclick="app.lookupExtracted()"><i class="fa-solid fa-book-open"></i>Tra từ điển (điền IPA & nghĩa thiếu)</button></div></div>
    </div>
    <div class="space-y-2"><div class="flex flex-wrap items-center justify-between gap-2 text-xs"><div class="flex gap-2 items-center"><b class="text-sm">Kết quả: <span id="ex-total">0</span></b><span class="chip bg-emerald-500/15 text-emerald-600">Mới <span id="ex-new">0</span></span><span class="chip bg-amber-500/15 text-amber-600">Đã có <span id="ex-dup">0</span></span></div><div class="flex gap-3"><button class="text-brand-600 hover:underline" onclick="app.toggleAllEx(true)">Chọn từ mới</button><button class="text-slate-400 hover:underline" onclick="app.toggleAllEx(false)">Bỏ chọn</button></div></div>
     <div class="card overflow-auto max-h-80"><table class="w-full text-sm min-w-[720px]"><thead class="bg-slate-50 dark:bg-white/5 text-[11px] uppercase text-slate-500 sticky top-0"><tr><th class="p-2.5 w-10"></th><th class="p-2.5 text-left">Từ</th><th class="p-2.5 text-left w-20">Loại</th><th class="p-2.5 text-left w-32">IPA</th><th class="p-2.5 text-left">Nghĩa tiếng Việt</th><th class="p-2.5 text-left">Ví dụ</th></tr></thead><tbody id="ex-body" class="divide-y divide-slate-100 dark:divide-ink-line"></tbody></table></div></div>
   </div>
   <div class="modal-foot"><span id="ex-msg" class="text-xs text-slate-500"></span><div class="flex gap-2"><button class="btn-soft" onclick="app.closeModal()">Đóng</button><button class="btn-primary" onclick="app.importExtracted()"><i class="fa-solid fa-file-import"></i>Thêm từ đã chọn</button></div></div>
  </div></div>`;
  this.renderEx();
 },
 exTargetChange(){$('ex-newname').classList.toggle('hidden',$('ex-target').value!=='__NEW__');this.recheckDup();},
 loadSample(){$('ex-raw').value=['Resilient | [adj] kiên cường, bền bỉ | adj | Local communities proved resilient.','Ephemeral | [adj] phù du, chóng tàn | adj | Fame in the internet age can be ephemeral.','Scrutinize | [v] xem xét kỹ lưỡng | v | Auditors will scrutinize the financial reports.','Alleviate | [v] làm giảm bớt, xoa dịu | v | The new policy aims to alleviate traffic congestion.','Consignment','Incoterms','Letter of credit'].join('\n');$('ex-status').textContent='Đã nạp bảng mẫu (có từ thiếu nghĩa để thử tra từ điển)';this.parseRaw();},
 async handleUpload(e){
  const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;const st=$('ex-status');st.textContent=`Đang đọc “${f.name}”…`;const ext=f.name.split('.').pop().toLowerCase();
  try{let lines=[];
   if(ext==='pdf'){if(!window.pdfjsLib)throw new Error('pdf');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;for(let p=1;p<=pdf.numPages;p++){const tc=await(await pdf.getPage(p)).getTextContent();const rows=new Map();tc.items.forEach(it=>{const y=Math.round(it.transform[5]/4)*4;if(!rows.has(y))rows.set(y,[]);rows.get(y).push({x:it.transform[4],s:it.str.trim()});});[...rows.keys()].sort((a,b)=>b-a).forEach(y=>{const cells=rows.get(y).sort((a,b)=>a.x-b.x).map(c=>c.s).filter(Boolean);if(cells.length)lines.push(cells.join(' | '));});}}
   else if(ext==='docx'){if(!window.mammoth)throw new Error('docx');const r=await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()});const div=document.createElement('div');div.innerHTML=r.value;const trs=div.querySelectorAll('tr');if(trs.length)trs.forEach(tr=>{const cells=[...tr.querySelectorAll('td,th')].map(td=>td.textContent.trim().replace(/\s+/g,' ')).filter(Boolean);if(cells.length)lines.push(cells.join(' | '));});else div.querySelectorAll('p,li').forEach(p=>{const t=p.textContent.trim();if(t)lines.push(t);});}
   else lines=(await f.text()).split(/\r?\n/);
   $('ex-raw').value=lines.join('\n');st.textContent=`Đã đọc “${f.name}”`;this.parseRaw();
  }catch(x){st.textContent='Không đọc được file này — hãy dán nội dung vào ô bên cạnh.';}
 },
 parseRaw(){
  const raw=$('ex-raw').value.trim();if(!raw)return;const out=[];
  raw.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).forEach(line=>{
   if(/^(stt|no\.?|từ vựng|english|term|tiếng anh|word)\b/i.test(line))return;
   let parts;if(line.includes('|'))parts=line.split('|');else if(line.includes('\t'))parts=line.split('\t');else if(/\s[-–:]\s/.test(line))parts=line.split(/\s[-–:]\s/);else if(line.split(/\s+/).length<=4)parts=[line];else return;
   parts=parts.map(p=>p.trim()).filter(Boolean);if(parts.length>=2&&/^\d+[.)]?$/.test(parts[0]))parts.shift();
   const term=(parts[0]||'').replace(/^\d+[.)]\s*/,'').trim();if(!term||!/^[a-z][a-z '\-]*$/i.test(term))return;
   let def=parts[1]||'',pos=parts[2]&&parts[2].length<=12?parts[2]:'',note=parts[3]||(parts[2]&&parts[2].length>12?parts[2]:'');
   if(def&&pos&&!/^\[/.test(def))def=`[${pos.split(/[ ,]/)[0]}] ${def}`;
   out.push({term,definition:def,pos,note,ipaUK:'',ipaUS:'',en:'',audio:{},checked:true});
  });
  this.extracted=out;this.recheckDup();
  if(!out.length)this.toast('Không nhận diện được bảng — thử "Lấy từ khó trong đoạn văn"','error');
 },
 extractParagraph(){
  const raw=$('ex-raw').value;const stop=new Set('because between through without another however although whether therefore something everything anything nothing someone everyone people should would could their there these those which while where before after during against within around about other others really always usually never become became important different following example another government children important'.split(' '));
  const seen=new Set();const words=(raw.match(/[A-Za-z][A-Za-z'-]{6,}/g)||[]).map(w=>w.toLowerCase().replace(/'s$/,'')).filter(w=>{if(seen.has(w)||stop.has(w))return false;seen.add(w);return true;}).slice(0,40);
  if(!words.length)return this.toast('Không tìm thấy từ phù hợp','error');
  this.extracted=words.map(w=>{const m=raw.match(new RegExp(`[^.!?\\n]*\\b${escRe(w)}\\b[^.!?\\n]*[.!?]?`,'i'));return{term:w,definition:'',pos:'',note:m?m[0].trim():'',ipaUK:'',ipaUS:'',en:'',audio:{},checked:true};});
  this.recheckDup();this.toast(`Tìm thấy ${words.length} từ — bấm "Tra từ điển" để điền nghĩa`,'success');
 },
 async lookupExtracted(){
  if(!this.extracted.length)this.parseRaw();const todo=this.extracted.filter(x=>!x.definition||!x.ipaUK);if(!todo.length)return this.toast('Các từ đã đủ nghĩa và phiên âm');
  const btn=$('ex-lookup-btn');btn.disabled=true;let done=0;
  const work=async x=>{const res=await lookupWord(x.term);const chosen={};res.groups.forEach(g=>{chosen[g.pos]=new Set(g.vi.slice(0,3));});if(!x.definition)x.definition=defFromLookup(res,chosen);if(!x.pos)x.pos=posFromLookup(res);x.ipaUK=x.ipaUK||res.ipaUK;x.ipaUS=x.ipaUS||res.ipaUS;x.en=enFromLookup(res);x.audio=res.audio||{};x.variants=res.variants||[];x.family=res.family;if(!x.note)x.note=res.example;done++;$('ex-msg').textContent=`Đang tra… ${done}/${todo.length}`;};
  const q=[...todo];await Promise.all([0,1,2].map(async()=>{while(q.length)await work(q.shift());}));
  btn.disabled=false;$('ex-msg').textContent='';this.recheckDup();this.toast(`Đã tra ${todo.length} từ`,'success');
 },
 recheckDup(){
  const sel=$('ex-target');if(!sel)return;const set=this.sets.find(s=>s.id===sel.value);const pol=$('ex-policy').value;const have=new Set(set?set.cards.map(c=>c.term.toLowerCase()):[]);
  this.extracted.forEach(x=>{x.dup=have.has(x.term.toLowerCase());x.checked=x.dup?pol==='update':true;});this.renderEx();
 },
 renderEx(){
  const b=$('ex-body');if(!b)return;const E=this.extracted;
  $('ex-total').textContent=E.length;$('ex-new').textContent=E.filter(x=>!x.dup).length;$('ex-dup').textContent=E.filter(x=>x.dup).length;
  if(!E.length){b.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-slate-400 text-xs">Chưa có dữ liệu — tải file hoặc dán nội dung.</td></tr>`;return;}
  const inp=(i,k,cls)=>`<input value="${esc(E[i][k]||'')}" data-ex-i="${i}" data-ex-k="${esc(k)}" class="w-full bg-transparent outline-none border-b border-transparent focus:border-brand-500 ${cls||''}">`;
  b.innerHTML=E.map((x,i)=>`<tr class="${x.dup?'bg-amber-500/5':''}"><td class="p-2.5 text-center"><input type="checkbox" ${x.checked?'checked':''} data-ex-chk="${i}" class="w-4 h-4 accent-indigo-600"></td><td class="p-2.5">${inp(i,'term','font-semibold')}${x.dup?'<span class="chip bg-amber-500/15 text-amber-600 mt-1">Đã có</span>':''}</td><td class="p-2.5">${inp(i,'pos','text-brand-600')}</td><td class="p-2.5">${inp(i,'ipaUK','ipa text-xs')}</td><td class="p-2.5">${inp(i,'definition')}</td><td class="p-2.5">${inp(i,'note','text-xs italic text-slate-500')}</td></tr>`).join('');
 },
 toggleAllEx(on){this.extracted.forEach(x=>x.checked=on?!x.dup:false);this.renderEx();},
 importExtracted(){
  const pick=this.extracted.filter(x=>x.checked&&x.term.trim()&&x.definition.trim());if(!pick.length)return this.toast('Chưa chọn từ nào có đủ nghĩa','error');
  let set;const tv=$('ex-target').value;
  if(tv==='__NEW__'){set={id:uid('set'),preset:false,type:'topic',title:$('ex-newname').value.trim()||'Từ vựng từ tài liệu',category:'Tài liệu',level:'',description:'Trích xuất từ PDF / Word',bestMatchTime:null,cards:[]};this.sets.unshift(set);}else set=this.sets.find(s=>s.id===tv);
  if(!set)return;let add=0,upd=0;
  pick.forEach(x=>{const ex=set.cards.find(c=>c.term.toLowerCase()===x.term.trim().toLowerCase());const loc=LOCAL_INDEX.get(x.term.trim().toLowerCase());
   if(ex){ex.definition=x.definition;if(x.pos)ex.pos=x.pos;if(x.note)ex.note=x.note;if(x.ipaUK)ex.ipaUK=x.ipaUK;if(x.ipaUS)ex.ipaUS=x.ipaUS;upd++;}
   else{set.cards.push(normalizeCard({term:x.term.trim(),pos:x.pos,ipaUK:x.ipaUK||(loc&&loc.ipaUK)||'',ipaUS:x.ipaUS||(loc&&loc.ipaUS)||'',definition:x.definition.trim(),note:x.note||'',en:x.en||'',audio:x.audio||{},variants:x.variants||(loc&&loc.variants)||[],family:x.family||(loc&&loc.family)||{}}));add++;}});
  this.persist();this.closeModal();this.toast(`Đã thêm ${add} từ${upd?`, cập nhật ${upd} từ`:''} vào “${set.title}”`,'success');this.currentSetId=set.id;this.mode='flashcards';this.go('study');
 },

 /* ---------- Confirm / toast / keys / delegated events ---------- */
 closeConfirm(){$('confirm-root').innerHTML='';},
 confirm(title,msg,onOk){
  $('confirm-root').innerHTML=`<div class="modal-wrap z-[60]" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="card w-full sm:max-w-md p-5 space-y-4 rounded-b-none sm:rounded-2xl"><div class="flex gap-3"><div class="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 grid place-items-center shrink-0"><i class="fa-solid fa-triangle-exclamation"></i></div><div><h3 class="font-bold">${esc(title)}</h3><p class="text-sm text-slate-500 mt-0.5">${esc(msg)}</p></div></div><div class="flex justify-end gap-2"><button type="button" class="btn-soft" data-act="close-confirm">Hủy</button><button type="button" id="cf-ok" class="btn bg-rose-500 hover:bg-rose-600 text-white">Đồng ý</button></div></div></div>`;
  $('cf-ok').onclick=()=>{$('confirm-root').innerHTML='';onOk&&onOk();};
 },
 toast(msg,type){const el=document.createElement('div');el.className=`pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium transition-opacity duration-300 ${type==='success'?'bg-emerald-600 text-white':type==='error'?'bg-rose-600 text-white':'bg-slate-900 text-white dark:bg-white dark:text-slate-900'}`;el.textContent=msg;$('toast-container').appendChild(el);setTimeout(()=>{el.style.opacity='0';setTimeout(()=>el.remove(),300);},2800);},
 bindKeys(){
  window.addEventListener('keydown',e=>{
   if(e.key==='Escape'){
    if($('confirm-root')&&$('confirm-root').innerHTML){e.preventDefault();this.closeConfirm();return;}
    const br=$('bridge-root');if(br&&br.innerHTML&&this.bridgeCancel){e.preventDefault();this.bridgeCancel();return;}
    if($('modal-root')&&$('modal-root').innerHTML){e.preventDefault();this.closeModal();return;}
    if($('auth-root')&&$('auth-root').innerHTML&&!this.authChecking&&this.hideLogin){e.preventDefault();this.hideLogin();return;}
    if($('rd-pop')&&this.rdHidePop){e.preventDefault();this.rdHidePop();return;}
   }
   const tag=(document.activeElement&&document.activeElement.tagName||'').toLowerCase();if(['input','textarea','select'].includes(tag))return;
   if($('modal-root').innerHTML||$('confirm-root').innerHTML||($('auth-root')&&$('auth-root').innerHTML)||this.view!=='study')return;
   if(this.mode==='flashcards'&&this.fcView==='single'){if(e.code==='Space'){e.preventDefault();this.flipCard();}else if(e.key==='ArrowRight')this.moveFc(1);else if(e.key==='ArrowLeft')this.moveFc(-1);else if(e.key==='1')this.markFc(false);else if(e.key==='2')this.markFc(true);else if(e.key.toLowerCase()==='s')this.playCardAudio(this.fcDeck[this.fcIndex]);}
   else if(this.mode==='quiz'&&this.qz&&this.qz.type==='mc'){const n=parseInt(e.key,10);if(n>=1&&n<=4&&!this.qz.answered&&this.qz.opts[n-1])this.pickQuiz(this.qz.opts[n-1].id);else if(e.key==='Enter'&&this.qz.answered)this.nextQuiz();}
   else if(this.mode==='cloze'&&this.cz&&this.cz.list.length){const n=parseInt(e.key,10);const q=this.cz.list[this.cz.i];if(n>=1&&n<=q.options.length&&this.cz.picked===null)this.pickCloze(n-1);else if(e.key==='Enter'&&this.cz.picked!==null)this.nextCloze();}
  });
 },
 bindDelegatedEvents(){
  if(this._delBound)return;this._delBound=true;
  document.addEventListener('click',e=>{
   const el=e.target&&e.target.closest&&e.target.closest('[data-act]');
   if(!el)return;
   if(el.dataset.stop==='1')e.stopPropagation();
   const act=el.dataset.act,d=el.dataset;
   switch(act){
    case'open-set':this.openSet(d.id);break;
    case'open-set-mode':this.openSetMode(d.id,d.mode);break;
    case'open-editor':this.openEditor(d.id||null,d.tab||null);break;
    case'open-extractor':this.openExtractor(d.id||null);break;
    case'switch-mode':this.switchMode(d.v);break;
    case'set-level':this.setLevelFilter(d.v);break;
    case'set-topic':this.setTopicFilter(d.v);break;
    case'fc-filter':this.setFcFilter(d.v);break;
    case'say':this.say(d.id,d.acc||undefined);break;
    case'say-slow':this.saySlow(d.id);break;
    case'say-note':this.sayNote(d.id);break;
    case'tts':this.tts(d.text||'',d.acc||undefined,d.rate?parseFloat(d.rate):undefined);break;
    case'flip-mem':this.flipMem(d.id);break;
    case'pick-cloze':this.pickCloze(parseInt(d.idx,10));break;
    case'quiz-dir':this.setQuizDir(d.v);break;
    case'quiz-type':this.setQuizType(d.v);break;
    case'pick-quiz':this.pickQuiz(d.id);break;
    case'review-ids':{try{const ids=JSON.parse(d.ids||'[]');this.startReview(ids,d.mode||'flashcards',d.title||'');}catch(x){}break;}
    case'unpick-sc':this.unpickSc(parseInt(d.idx,10));break;
    case'pick-sc':this.pickSc(parseInt(d.idx,10));break;
    case'click-tile':this.clickTile(d.id);break;
    case'lookup-row':this.lookupRow(d.id);break;
    case'play-row':this.playRow(d.id,d.acc);break;
    case'remove-row':this.removeRow(d.id);break;
    case'pick-ac':this.pickAc(d.id,d.term||'');break;
    case'toggle-sense':this.toggleSense(d.id,parseInt(d.gi,10),parseInt(d.vi,10));break;
    case'ed-tab':this.setEdTab(d.v);break;
    case'quick-save-gem':this.quickSaveGemKey(d.inp);break;
    case'ai-lookup':this.aiLookup(d.where);break;
    case'quick-lookup':this.quickLookup(d.where);break;
    case'ai-history':{const inp=$('ai-q-'+d.where);if(inp)inp.value=d.q||'';this.aiLookup(d.where);break;}
    case'ai-say':this.aiSay(d.term||'',d.acc);break;
    case'copy-text':this.copyText(d.text||'',d.msg||'');break;
    case'copy-fb-rules':this.copyText(FB_RULES,'Đã sao chép Rules');break;
    case'clear-fb-cfg':this.clearFbConfig();break;
    case'clear-gem-key':this.clearGemKey();break;
    case'close-confirm':this.closeConfirm();break;
    case'export-set':this.exportSet(d.kind,d.id);break;
    case'card-action':this.cardAction(d.id,d.op);break;
    case'send-chat-chip':this.sendChat(d.text||'');break;
    case'set-pron-mode':if(d.v==='ai'&&!this.gemKey())this.openSettings('ai');else this.setPronMode(d.v);break;
    case'set-speak-scope':this.setSpeakScope(d.v);break;
    case'set-ai-provider':this.setAiProvider(d.v);break;
    case'rd-level':if(this.rd){this.rd.level=d.v;this.renderReading();}break;
    case'rd-toggle':this.rdToggle(d.key,d.v);break;
    case'rd-review':this.rdReview(d.id);break;
    case'rd-go-q':this.rdGoQ(parseInt(d.q,10));break;
    case'rd-remove-hl':this.rdRemoveHl(parseInt(d.pi,10),d.text||'');break;
    case'rd-speak-para':this.rdSpeakPara(parseInt(d.pi,10));break;
    case'rd-translate':this.rdTranslate(parseInt(d.pi,10));break;
    case'rd-evidence':this.rdShowEvidence(parseInt(d.q,10));break;
    case'rd-answer':this.rdAnswer(parseInt(d.q,10),d.v,parseInt(d.multi||'0',10));break;
    case'rd-tab':if(this.rd){this.rd.tab=d.v;this.renderReadResult();}break;
    case'rd-pick-all':this.rdPickAll(d.on==='1');break;
    case'rd-say':e.preventDefault();this.rdSay(parseInt(d.idx,10));break;
    case'rd-pop-say':this.rdPopSay(d.acc||undefined);break;
    case'reset-lesson-cycle':this.resetLessonCycle();break;
    case'practice-weak-phonemes':this.practiceWeakPhonemes(d.phoneme||'');break;
    case'prune-history':this.pruneOldHistory();break;
    case't2-check-offline':this.checkTask2Offline();break;
    case't2-check-ai':this.checkTask2AI();break;
    case'open-file-click':{const inp=$(d.target);if(inp)inp.click();break;}
   }
  });
  document.addEventListener('keydown',e=>{
   const el=e.target&&e.target.closest&&e.target.closest('[data-kbd-click]');
   if(el&&(e.key==='Enter'||e.key===' ')){
    e.preventDefault();
    if(el.dataset.kbdClick==='flip-card')this.flipCard();
    else if(el.dataset.kbdClick==='flip-mem')this.flipMem(el.dataset.id);
    return;
   }
   const ent=e.target&&e.target.closest&&e.target.closest('[data-enter-act]');
   if(ent&&e.key==='Enter'){
    e.preventDefault();
    if(ent.dataset.enterAct==='quick-save-gem')this.quickSaveGemKey(ent.id);
    else if(ent.dataset.enterAct==='ai-lookup')this.aiLookup(ent.dataset.where);
   }
  });
  document.addEventListener('input',e=>{
   const t=e.target;if(!t||!t.dataset)return;
   if(t.dataset.termRow)this.onTermInput(t,t.dataset.termRow);
   else if(t.dataset.exI!==undefined&&t.dataset.exK){const i=parseInt(t.dataset.exI,10);if(this.extracted[i])this.extracted[i][t.dataset.exK]=t.value;}
   else if(t.dataset.rdAns&&t.tagName==='INPUT')this.rdAnswer(parseInt(t.dataset.rdAns,10),t.value);
   else if(t.id==='t2-input'&&this.spk&&this.spk.list[this.spk.i]){this.t2Drafts[this.spk.list[this.spk.i].id]=t.value;}
  });
  document.addEventListener('focusin',e=>{
   const t=e.target;if(t&&t.dataset&&t.dataset.termRow)this.onTermInput(t,t.dataset.termRow);
  });
  document.addEventListener('change',e=>{
   const t=e.target;if(!t||!t.dataset)return;
   if(t.dataset.exChk!==undefined){const i=parseInt(t.dataset.exChk,10);if(this.extracted[i])this.extracted[i].checked=t.checked;}
   else if(t.dataset.exMap)this.setExMap(t.dataset.exMap,t.value);
   else if(t.dataset.voiceLang)this.setVoice(t.dataset.voiceLang,t.value);
   else if(t.dataset.rdAns&&t.tagName==='SELECT')this.rdAnswer(parseInt(t.dataset.rdAns,10),t.value);
   else if(t.dataset.rdPick)this.rdPick(t.dataset.rdPick,t.checked);
  });
 }
};
window.app=app;



/* =====================================================================
 * PHẦN MỞ RỘNG v4: biểu tượng, thư mục, nhập file 2 cột, AI tra từ điển,
 * kế hoạch học cá nhân
 * ===================================================================== */
function syncThemeColor(){const m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',document.documentElement.classList.contains('dark')?'#171613':'#f7f5f0');}
function icoSvg(k,cls){const x=ICONS[k];if(!x||!x.svg)return'';const big=/\bw-(7|8|9|10|11|12|14|16)\b/.test(cls);return`<svg class="ico ${cls} shrink-0 select-none${big?' fi-lg':''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${x.svg}</svg>`;}
function ico(k,cls='w-6 h-6'){return icoSvg(k,cls);}
const AI_KEY_STORE='linhlam_ai_key';
const TOPIC_META=TOPIC_BANK.map(t=>({key:t.key,title:t.title}));

Object.assign(app,{
 topicFilter:'all',exRows:[],exMap:{en:0,vi:1,pos:-1,ex:-1},edTab:'manual',aiBusy:false,aiLast:null,

 /* ---------- Storage: thêm di chuyển bộ cũ & thư mục ---------- */
 load(){
  let d=null;try{d=JSON.parse(localStorage.getItem(STORE_KEY)||'null');}catch(e){}
  if(!d||!Array.isArray(d.sets)){
   d={version:4,sets:[],daily:{},prefs:{}};
   try{const old=JSON.parse(localStorage.getItem(OLD_KEY)||'null');if(Array.isArray(old))old.forEach(s=>d.sets.push({...s,preset:false,level:'',type:'topic',folder:'Học phần cũ',category:s.category||'Học phần cũ',cards:(s.cards||[]).map(c=>normalizeCard({...c,ipaUK:c.phonetic}))}));}catch(e){}
  }
  d.daily=d.daily||{};d.prefs=Object.assign({accent:'uk',sound:true,aiModel:CLAUDE_DEFAULT,aiHistory:[]},d.prefs||{});
  d.prefs.aiModel=migrateAiModel(d.prefs.aiModel);
  const fresh=buildPresetSets();const valid=new Set(fresh.map(s=>s.id));
  d.sets=d.sets.filter(s=>{if(!s.preset||valid.has(s.id))return true;if((s.cards||[]).some(c=>c.srs&&c.srs.seen)){s.preset=false;s.folder='Bộ cũ (phiên bản trước)';return true;}return false;});
  fresh.forEach(p=>{const ex=d.sets.find(s=>s.id===p.id);if(!ex)d.sets.push(p);else{ex.topic=p.topic;ex.icon=p.icon;ex.title=p.title;ex.description=p.description;ex.type=p.type;}});
  d.sets.forEach(s=>{s.cards=(s.cards||[]).map(normalizeCard);});
  d.version=4;this.data=d;this.persist();
 },
 folders(){return[...new Set(this.sets.filter(s=>!s.preset).map(s=>s.folder||'').filter(Boolean))].sort();},

 /* ---------- Navigation ---------- */
 go(view){
  this.stopMatchTimer();this.stopRecording();this.view=view;
  ['library','study','stats','plan','ai','reading'].forEach(v=>{const el=$('view-'+v);if(el)el.classList.toggle('hidden',v!==view);});
  ({library:()=>this.renderLibrary(),stats:()=>this.renderStats(),study:()=>this.renderStudy(),plan:()=>this.renderPlan(),ai:()=>this.renderAI(),reading:()=>this.renderReading()})[view]();
  this.updateNav();window.scrollTo({top:0});
 },
 paintStaticIcons(){document.querySelectorAll('[data-ico]').forEach(el=>{el.innerHTML=ico(el.dataset.ico,el.dataset.cls||'w-6 h-6');});},

 /* ---------- Library (có hình ảnh, lọc chủ đề, thư mục) ---------- */
 setTopicFilter(t){this.topicFilter=t;this.renderLibrary();},
 renderLibrary(){
  const all=this.allCards(),due=all.filter(isDue).length,learned=all.filter(c=>c.srs.seen).length,mastered=all.filter(c=>cardState(c)==='mastered').length,streak=this.streak();
  const dateStr=new Date().toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'numeric'});
  const plan=this.data.prefs.plan;const pc=plan?this.computePlan(plan):null;const tset=pc&&pc.today;
  const d=this.dayStat(dayKey());
  const levelTabs=[['all','Tất cả','sparkles'],...LEVELS.map(l=>[l,l,l]),['mine','Của tôi','mine']];
  $('view-library').innerHTML=`<div class="space-y-6">
   <div class="card p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4">
    <div class="flex items-center gap-3 flex-1 min-w-0">${ico('fire','w-12 h-12')}
     <div class="min-w-0"><p class="text-xs uppercase tracking-wide text-slate-400 font-semibold">${esc(dateStr)} · ${streak} ngày liên tiếp</p>
      <h1 class="text-lg sm:text-xl font-bold mt-0.5">${due?`${due} từ đến hạn ôn tập`:learned?'Đã ôn hết từ đến hạn':'Chọn một bộ từ để bắt đầu'}</h1>
      <p class="text-sm text-slate-500">${learned} đã học · ${mastered} thành thạo${pc?` · Hôm nay: <b>${d.nw}/${pc.perDay}</b> từ mới theo kế hoạch`:''}</p></div></div>
    <div class="flex flex-wrap gap-2">
     <button type="button" onclick="app.startReview()" class="btn-primary">${ico('review','w-5 h-5')}Ôn ngay</button>
     ${tset?`<button type="button" data-act="open-set" data-id="${esc(tset.s.id)}" class="btn-soft max-w-[16rem]">${ico(tset.s.icon||'mine','w-5 h-5')}<span class="truncate">Học tiếp: ${esc(tset.s.title)} ${esc(tset.s.level||'')}</span></button>`:`<button type="button" onclick="app.go('plan')" class="btn-soft">${ico('plan','w-5 h-5')}Lập kế hoạch học</button>`}
    </div>
   </div>
   <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
    <button type="button" onclick="app.openEditor()" class="card p-3 flex items-center gap-2.5 hover:border-brand-400 hover:shadow-sm transition text-left">${ico('add','w-9 h-9')}<span class="text-sm font-semibold leading-tight">Thêm từ mới</span></button>
    <button type="button" onclick="app.openEditor(null,'file')" class="card p-3 flex items-center gap-2.5 hover:border-brand-400 hover:shadow-sm transition text-left">${ico('import','w-9 h-9')}<span class="text-sm font-semibold leading-tight">Nhập từ PDF / Word</span></button>
    <button type="button" onclick="app.go('ai')" class="card p-3 flex items-center gap-2.5 hover:border-brand-400 hover:shadow-sm transition text-left">${ico('ai','w-9 h-9')}<span class="text-sm font-semibold leading-tight">Tra từ điển AI</span></button>
    <button type="button" onclick="app.go('plan')" class="card p-3 flex items-center gap-2.5 hover:border-brand-400 hover:shadow-sm transition text-left">${ico('plan','w-9 h-9')}<span class="text-sm font-semibold leading-tight">Kế hoạch học</span></button>
   </div>
   <div class="space-y-3">
    <div class="flex flex-col sm:flex-row gap-2">
     <div class="relative flex-1">${ico('search','w-5 h-5 absolute left-2.5 top-1/2 -translate-y-1/2')}<input aria-label="Tìm bộ từ hoặc từ vựng" value="${esc(this.search)}" oninput="app.onSearch(this.value)" placeholder="Tìm bộ từ hoặc từ vựng (Anh / Việt)…" class="input pl-10"></div>
     <div class="flex gap-2"><button type="button" onclick="app.exportBackup()" class="btn-soft whitespace-nowrap"><i class="fa-solid fa-download"></i>Sao lưu</button><button type="button" data-act="open-file-click" data-target="backup-file" class="btn-soft whitespace-nowrap"><i class="fa-solid fa-upload"></i>Khôi phục</button></div>
    </div>
    <div class="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4">${levelTabs.map(([k,l,ic])=>`<button type="button" data-act="set-level" data-v="${esc(k)}" class="tab py-1.5 ${this.levelFilter===k?'on':''}">${ico(ic,'w-5 h-5')}${esc(l)}</button>`).join('')}</div>
    ${this.levelFilter==='mine'?'':`<div class="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4">${[['all','Mọi chủ đề','sparkles'],...TOPIC_META.map(t=>[t.key,t.title,t.key])].map(([k,l,ic])=>`<button type="button" data-act="set-topic" data-v="${esc(k)}" class="tab py-1 text-xs ${this.topicFilter===k?'on':''}">${ico(ic,'w-4 h-4')}${esc(l)}</button>`).join('')}</div>`}
   </div>
   <div id="lib-grid" class="space-y-8"></div>
   <div class="text-center"><button onclick="app.confirmResetPresets()" class="text-xs text-slate-400 hover:text-brand-600"><i class="fa-solid fa-arrow-rotate-left mr-1"></i>Khôi phục các bộ có sẵn về trạng thái gốc</button></div>
  </div>`;
  this.renderLibraryGrid();
 },
 renderLibraryGrid(){
  const q=this.search,nq=normVi(q);
  const match=s=>!q||s.title.toLowerCase().includes(q)||(s.folder||'').toLowerCase().includes(q)||s.cards.some(c=>c.term.toLowerCase().includes(q)||normVi(c.definition).includes(nq));
  const tf=s=>this.topicFilter==='all'||s.topic===this.topicFilter;
  let html='';
  if(this.levelFilter!=='mine')PRESET_LEVELS.filter(L=>this.levelFilter==='all'||L.code===this.levelFilter).forEach(L=>{
   const sets=this.sets.filter(s=>s.preset&&s.level===L.code&&tf(s)&&match(s));if(!sets.length)return;
   const n=sets.reduce((a,s)=>a+s.cards.length,0);
   html+=`<div class="space-y-3"><div class="flex items-center gap-2.5">${ico(L.code,'w-9 h-9')}<div><h2 class="font-bold">${levelChip(L.code)} ${esc(L.name)}</h2><p class="text-xs text-slate-500">${esc(L.desc)} · ${sets.length} bộ · ${n} từ</p></div></div><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${sets.map(s=>this.setCardHtml(s)).join('')}</div></div>`;
  });
  if(this.levelFilter==='all'||this.levelFilter==='mine'){
   const mine=this.sets.filter(s=>!s.preset&&match(s));
   if(mine.length||!q){
    const byF={};mine.forEach(s=>{const f=s.folder||'Chưa phân loại';(byF[f]=byF[f]||[]).push(s);});
    const empty=`<button onclick="app.openEditor()" class="card border-dashed p-5 text-left hover:border-brand-400 transition flex gap-3 items-center">${ico('add','w-10 h-10')}<div><p class="font-semibold">Tạo học phần đầu tiên</p><p class="text-xs text-slate-500 mt-1">Gõ vài chữ cái là có gợi ý; tự tra phiên âm, âm thanh và nghĩa — hoặc nhập cả bảng từ PDF/Word.</p></div></button>`;
    html+=`<div class="space-y-3"><div class="flex items-center gap-2.5">${ico('mine','w-9 h-9')}<div><h2 class="font-bold">Học phần của tôi</h2><p class="text-xs text-slate-500">Sắp xếp theo thư mục</p></div></div>
     ${mine.length?Object.keys(byF).sort().map(f=>`<div class="space-y-2"><p class="text-xs font-semibold uppercase tracking-wide text-slate-400"><i class="fa-solid fa-folder mr-1"></i>${esc(f)}</p><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${byF[f].map(s=>this.setCardHtml(s)).join('')}</div></div>`).join(''):`<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${empty}</div>`}</div>`;
   }
  }
  $('lib-grid').innerHTML=html||`<div class="card p-10 text-center text-slate-500">Không tìm thấy kết quả.</div>`;
 },
 setCardHtml(s){
  const n=s.cards.length,pct=n?Math.round(s.cards.reduce((a,c)=>a+strength(c),0)/n*100):0,learned=s.cards.filter(c=>c.srs.seen).length,due=s.cards.filter(isDue).length;
  const icon=ICONS[s.icon]?s.icon:(s.preset?'dict':'mine');
  return`<button type="button" data-act="open-set" data-id="${esc(s.id)}" class="card p-4 text-left hover:border-brand-400 hover:shadow-md hover:-translate-y-0.5 transition flex gap-3.5">
   <div class="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-white/5 grid place-items-center shrink-0">${ico(icon,'w-11 h-11')}</div>
   <div class="flex-1 min-w-0 flex flex-col gap-2">
    <div class="flex items-center gap-1.5 flex-wrap">${levelChip(s.level)}<span class="chip bg-slate-500/10 text-slate-500">${esc(s.preset?TYPE_LABEL[s.type]||'Chủ đề':s.category||'Của tôi')}</span><span class="text-[11px] text-slate-400 ml-auto">${n} từ</span></div>
    <h3 class="font-semibold leading-snug line-clamp-2">${esc(s.title)}</h3>
    <div class="mt-auto space-y-1"><div class="flex justify-between text-[11px] text-slate-500"><span>Độ chắc ${pct}%</span><span>${due?`<b class="text-amber-500">${due} cần ôn</b>`:`${learned}/${n} đã học`}</span></div>
    <div class="h-1.5 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden"><div class="h-full rounded-full bg-brand-500" style="width:${pct}%"></div></div></div>
   </div></button>`;
 },

 /* ---------- Editor có 3 tab: nhập tay / từ file / tra AI ---------- */
 openEditor(setId,tab){
  const set=setId?this.sets.find(s=>s.id===setId):null;this.editingSetId=set?set.id:null;this.rowState={};this.extracted=[];this.exRows=[];
  const folders=this.folders();
  $('modal-root').innerHTML=`<div class="modal-wrap" role="dialog" aria-modal="true" aria-label="${set?'Thêm hoặc sửa từ':'Thêm từ mới'}"><div class="modal-box sm:max-w-5xl">
   <div class="modal-head"><div class="flex items-center gap-3">${ico('add','w-9 h-9')}<div><h2 class="font-bold text-lg">${set?'Thêm / sửa từ: '+esc(set.title):'Thêm từ mới'}</h2><p class="text-xs text-slate-500">Nhập tay, nhập cả bảng từ file, hoặc tra bằng AI</p></div></div><button type="button" class="btn-icon" aria-label="Đóng hộp thoại" onclick="app.closeModal()"><i class="fa-solid fa-xmark"></i></button></div>
   <div class="px-4 sm:px-6 pt-3 bg-white dark:bg-ink-card border-b border-slate-200 dark:border-ink-line flex shrink-0 gap-1 overflow-x-auto no-scrollbar">
    ${[['manual','add','Nhập từng từ'],['file','import','Từ file PDF / Word (2 cột)'],['ai','ai','Tra bằng AI']].map(([k,ic,l])=>`<button type="button" id="edt-${esc(k)}" data-act="ed-tab" data-v="${esc(k)}" class="flex items-center gap-2 px-3 py-2 text-sm font-semibold border-b-2 whitespace-nowrap -mb-px">${ico(ic,'w-5 h-5')}${esc(l)}</button>`).join('')}
   </div>
   <div class="modal-body">
    <div id="edp-manual" class="space-y-5">
     ${this.guideHtml('editor')}
     <datalist id="folder-list">${folders.map(f=>`<option value="${esc(f)}">`).join('')}</datalist>
     <div class="grid sm:grid-cols-4 gap-3">
      <div class="sm:col-span-2"><label class="label">Tên học phần *</label><input id="ed-title" class="input font-semibold" value="${esc(set?set.title:'')}" placeholder="VD: Chương 3 – Luật thương mại quốc tế"></div>
      <div><label class="label">Thư mục</label><input id="ed-folder" list="folder-list" class="input" value="${esc(set?set.folder||'':'')}" placeholder="VD: Luật TMQT" ${set&&set.preset?'disabled':''}></div>
      <div><label class="label">Trình độ</label><select id="ed-level" class="input">${['','A1','A2','B1','B2','C1','C2'].map(l=>`<option value="${l}" ${set&&set.level===l?'selected':''}>${l||'— Không —'}</option>`).join('')}</select></div>
      <div class="sm:col-span-2"><label class="label">Nhóm</label><input id="ed-cat" class="input" value="${esc(set?set.category||'':'')}" placeholder="IELTS, TOEIC, Môn học…"></div>
      <div class="sm:col-span-2"><label class="label">Mô tả</label><input id="ed-desc" class="input" value="${esc(set?set.description||'':'')}"></div>
     </div>
     <details class="card p-3"><summary class="cursor-pointer text-sm font-semibold"><i class="fa-solid fa-bolt text-amber-500 mr-1"></i>Thêm nhanh nhiều từ cùng lúc</summary><div class="mt-3 space-y-2"><textarea id="ed-bulk" rows="3" class="input font-mono text-xs" placeholder="Mỗi dòng một từ, ví dụ:&#10;tariff&#10;arbitration&#10;breach"></textarea><button class="btn-soft text-xs" onclick="app.bulkAdd()"><i class="fa-solid fa-wand-magic-sparkles"></i>Thêm & tra từ điển tất cả</button></div></details>
     <div class="flex items-center justify-between"><h3 class="text-sm font-semibold">Danh sách từ (<span id="ed-count">0</span>)</h3><button class="btn-soft text-xs py-1.5" onclick="app.lookupAllRows()"><i class="fa-solid fa-book-open"></i>Tra từ điển các từ còn trống</button></div>
     <div id="ed-rows" class="space-y-3"></div>
     <button onclick="app.addRow()" class="w-full py-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-ink-line hover:border-brand-500 text-slate-500 hover:text-brand-600 font-semibold text-sm transition"><i class="fa-solid fa-plus mr-1"></i>Thêm từ</button>
    </div>
    <div id="edp-file" class="hidden">${this.exBodyHtml(set?set.id:'__NEW__')}</div>
    <div id="edp-ai" class="hidden">${this.aiPanelHtml('editor')}</div>
   </div>
   <div class="modal-foot"><span id="ed-err" class="text-xs font-semibold text-rose-500"></span><span id="ex-msg" class="text-xs text-slate-500"></span><div class="flex gap-2"><button class="btn-soft" onclick="app.closeModal()">Đóng</button><button id="ed-save" class="btn-primary" onclick="app.saveEditor()"><i class="fa-solid fa-floppy-disk"></i>Lưu học phần</button><button id="ex-import" class="btn-primary hidden" onclick="app.importExtracted()"><i class="fa-solid fa-file-import"></i>Thêm từ đã chọn</button></div></div>
  </div></div>`;
  if(set)set.cards.forEach(c=>this.addRow(c));else{this.addRow();this.addRow();}
  this.setEdTab(tab||'manual');this.renderEx();
 },
 setEdTab(t){
  this.edTab=t;['manual','file','ai'].forEach(k=>{$('edp-'+k).classList.toggle('hidden',k!==t);const b=$('edt-'+k);b.className=`flex items-center gap-2 px-3 py-2 text-sm font-semibold border-b-2 whitespace-nowrap -mb-px ${k===t?'border-brand-600 text-brand-700 dark:text-brand-300':'border-transparent text-slate-500'}`;});
  $('ed-save').classList.toggle('hidden',t!=='manual');$('ex-import').classList.toggle('hidden',t!=='file');$('ed-err').textContent='';
  if(t==='ai')setTimeout(()=>{const i=$('ai-q-editor');if(i)i.focus();},50);
 },
 openExtractor(defId){const id=defId||(this.currentSetId&&this.currentSetId!=='__review__'?this.currentSetId:null);const s=id&&this.sets.find(x=>x.id===id);this.openEditor(s&&!s.preset?s.id:null,'file');if(s){const sel=$('ex-target');if(sel){sel.value=s.id;this.exTargetChange();}}},

 /* ---------- Nhập file 2 cột ---------- */
 exTargetOptions(selected){
  const mine=this.sets.filter(s=>!s.preset);const byF={};mine.forEach(s=>{const f=s.folder||'Chưa phân loại';(byF[f]=byF[f]||[]).push(s);});
  let h=`<option value="__NEW__" ${selected==='__NEW__'?'selected':''}>+ Tạo học phần mới…</option>`;
  Object.keys(byF).sort().forEach(f=>{h+=`<optgroup label="${esc(f)}">${byF[f].map(s=>`<option value="${s.id}" ${s.id===selected?'selected':''}>${esc(s.title)} (${s.cards.length} từ)</option>`).join('')}</optgroup>`;});
  h+=`<optgroup label="Bộ có sẵn">${this.sets.filter(s=>s.preset).map(s=>`<option value="${s.id}" ${s.id===selected?'selected':''}>${s.level} · ${esc(s.title)}</option>`).join('')}</optgroup>`;
  return h;
 },
 exBodyHtml(target){
  const isNew=target==='__NEW__';
  return`<div class="space-y-5">${this.guideHtml('extract')}
   <div class="grid md:grid-cols-3 gap-3">
    <div class="md:col-span-2"><label class="label">Đưa từ vào học phần (thư mục)</label><select id="ex-target" class="input" onchange="app.exTargetChange()">${this.exTargetOptions(target)}</select>
     <div id="ex-newbox" class="grid sm:grid-cols-2 gap-2 mt-2 ${isNew?'':'hidden'}"><input id="ex-newname" class="input" placeholder="Tên học phần mới"><input id="ex-newfolder" list="folder-list" class="input" placeholder="Thư mục (VD: Luật TMQT)"></div></div>
    <div><label class="label">Từ đã có trong học phần</label><select id="ex-policy" class="input" onchange="app.recheckDup()"><option value="skip">Bỏ qua, không thêm lại</option><option value="update">Cập nhật nghĩa mới</option></select></div>
   </div>
   <div class="grid lg:grid-cols-12 gap-3">
    <label class="lg:col-span-4 rounded-2xl border-2 border-dashed border-brand-300 dark:border-brand-500/40 p-5 text-center space-y-2 flex flex-col items-center justify-center cursor-pointer hover:bg-brand-50/50 dark:hover:bg-white/5" ondragover="event.preventDefault()" ondrop="event.preventDefault();app.handleUpload({target:{files:event.dataTransfer.files,value:''}})">
     ${ico('import','w-12 h-12')}<p class="text-sm font-semibold">Chọn hoặc kéo thả file</p><p class="text-xs text-slate-500">PDF, Word (.docx), .txt, .csv — bảng 2 cột Anh | Việt</p>
     <input type="file" id="ex-file" accept=".pdf,.docx,.txt,.csv" class="hidden" onchange="app.handleUpload(event)"><span class="btn-primary text-xs py-1.5">Chọn file</span>
     <button type="button" class="text-xs text-brand-600 hover:underline" onclick="event.preventDefault();app.loadSample()">Thử với bảng mẫu</button><p id="ex-status" class="text-xs text-emerald-600"></p>
    </label>
    <div class="lg:col-span-8 space-y-2"><textarea id="ex-raw" rows="6" class="input font-mono text-xs" placeholder="…hoặc dán bảng copy từ Word / Excel / PDF:&#10;tariff | thuế quan&#10;quota | hạn ngạch&#10;…hoặc dán cả đoạn văn tiếng Anh"></textarea>
     <div class="flex flex-wrap gap-2 justify-end"><button class="btn-soft text-xs" onclick="app.parseRaw()"><i class="fa-solid fa-table-columns"></i>Đọc thành 2 cột</button><button class="btn-soft text-xs" onclick="app.extractParagraph()"><i class="fa-solid fa-highlighter"></i>Lấy từ khó trong đoạn văn</button><button id="ex-lookup-btn" class="btn-soft text-xs" onclick="app.lookupExtracted()"><i class="fa-solid fa-book-open"></i>Bổ sung IPA & nghĩa còn thiếu</button></div></div>
   </div>
   <div id="ex-map" class="hidden card p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs"></div>
   <div class="space-y-2"><div class="flex flex-wrap items-center justify-between gap-2 text-xs"><div class="flex gap-2 items-center flex-wrap"><b class="text-sm">Duyệt file: <span id="ex-total">0</span> dòng</b><span class="chip bg-emerald-500/15 text-emerald-600">Mới <span id="ex-new">0</span></span><span class="chip bg-amber-500/15 text-amber-600">Đã có <span id="ex-dup">0</span></span><span class="chip bg-slate-500/15 text-slate-500">Trùng trong file <span id="ex-fdup">0</span></span></div><div class="flex gap-3"><button class="text-brand-600 hover:underline" onclick="app.toggleAllEx(true)">Chọn từ mới</button><button class="text-slate-400 hover:underline" onclick="app.toggleAllEx(false)">Bỏ chọn</button></div></div>
    <div class="card overflow-auto max-h-[22rem]"><table class="w-full text-sm min-w-[640px]"><thead class="bg-slate-50 dark:bg-white/5 text-[11px] uppercase text-slate-500 sticky top-0 z-10"><tr><th class="p-2.5 w-10"></th><th class="p-2.5 text-left w-[28%]">Cột tiếng Anh</th><th class="p-2.5 text-left">Cột tiếng Việt</th><th class="p-2.5 text-left w-20">Từ loại</th><th class="p-2.5 text-left w-32">IPA</th><th class="p-2.5 text-left w-24">Trạng thái</th></tr></thead><tbody id="ex-body" class="divide-y divide-slate-100 dark:divide-ink-line"></tbody></table></div></div>
  </div>`;
 },
 exTargetChange(){$('ex-newbox').classList.toggle('hidden',$('ex-target').value!=='__NEW__');this.recheckDup();},
 loadSample(){$('ex-raw').value=['STT | Tiếng Anh | Tiếng Việt','1 | tariff | thuế quan','2 | quota | hạn ngạch','3 | consignment | lô hàng gửi, hàng ký gửi','4 | letter of credit | thư tín dụng','5 | arbitration | trọng tài thương mại','6 | tariff | biểu thuế','7 | bill of lading |','8 | force majeure | bất khả kháng'].join('\n');$('ex-status').textContent='Đã nạp bảng mẫu (có dòng trùng & dòng thiếu nghĩa)';this.parseRaw();},
 async handleUpload(e){
  const f=e.target.files&&e.target.files[0];if(e.target.value!==undefined)try{e.target.value='';}catch(x){}if(!f)return;const st=$('ex-status');st.textContent=`Đang đọc “${f.name}”…`;const ext=f.name.split('.').pop().toLowerCase();
  try{let lines=[];
   if(ext==='pdf'){await this.loadLib('pdf');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;
    for(let p=1;p<=pdf.numPages;p++){const tc=await(await pdf.getPage(p)).getTextContent();const rows=new Map();
     tc.items.forEach(it=>{if(!it.str||!it.str.trim())return;const y=Math.round(it.transform[5]/3)*3;if(!rows.has(y))rows.set(y,[]);rows.get(y).push({x:it.transform[4],w:it.width||0,h:Math.abs(it.transform[3])||it.height||10,s:it.str});});
     [...rows.keys()].sort((a,b)=>b-a).forEach(y=>{const items=rows.get(y).sort((a,b)=>a.x-b.x);const cells=[];let cur=null;
      items.forEach(it=>{if(cur&&it.x-cur.end<it.h*1.4){cur.s+=(it.x-cur.end>it.h*0.12&&!cur.s.endsWith(' ')?' ':'')+it.s;cur.end=it.x+it.w;}else{cur={s:it.s,end:it.x+it.w};cells.push(cur);}});
      const c=cells.map(x=>x.s.trim()).filter(Boolean);if(c.length)lines.push(c.join(' | '));});}}
   else if(ext==='docx'){await this.loadLib('docx');const r=await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()});const div=document.createElement('div');div.innerHTML=r.value;const trs=div.querySelectorAll('tr');
    if(trs.length)trs.forEach(tr=>{const cells=[...tr.querySelectorAll('td,th')].map(td=>td.textContent.trim().replace(/\s+/g,' ').replace(/\|/g,'/'));if(cells.some(Boolean))lines.push(cells.join(' | '));});
    else div.querySelectorAll('p,li').forEach(p=>{const t=p.textContent.trim();if(t)lines.push(t);});}
   else lines=(await f.text()).split(/\r?\n/).map(l=>ext==='csv'&&!l.includes('|')?l.split(/[,;](?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.replace(/^"|"$/g,'').trim()).join(' | '):l);
   $('ex-raw').value=lines.join('\n');st.textContent=`Đã đọc “${f.name}” — ${lines.length} dòng`;this.parseRaw();
  }catch(x){st.textContent='Không đọc được file này — hãy dán nội dung vào ô bên cạnh.';}
 },
 parseRaw(){
  const raw=$('ex-raw').value.trim();if(!raw)return this.toast('Chưa có nội dung để đọc','error');
  let rows=raw.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{let p;if(l.includes('|'))p=l.split('|');else if(l.includes('\t'))p=l.split('\t');else if(/\s[-–:=]\s/.test(l))p=l.split(/\s[-–:=]\s/);else if(l.split(/\s+/).length<=4)p=[l];else return null;return p.map(x=>x.trim());}).filter(Boolean);
  if(!rows.length)return this.toast('Không nhận diện được bảng — thử "Lấy từ khó trong đoạn văn"','error');
  const n=Math.max(...rows.map(r=>r.length));rows=rows.map(r=>{while(r.length<n)r.push('');return r;});
  if(n>1&&rows.filter(r=>/^\d+[.)]?$/.test(r[0])).length>=rows.length*0.6)rows=rows.map(r=>r.slice(1));
  this.exRows=rows;this.exMap=this.detectCols(rows);this.buildCandidates();
 },
 detectCols(rows){
  const n=rows[0].length;const hasVi=s=>/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(s);
  const sc=[...Array(n)].map((_,i)=>{const cells=rows.map(r=>r[i]).filter(Boolean);const k=cells.length||1;
   return{en:cells.map(c=>splitTermCell(c).term).filter(c=>/^[A-Za-z][A-Za-z '’\-().]*$/.test(c)&&c.split(/\s+/).length<=5).length/k,vi:cells.filter(hasVi).length/k,pos:cells.filter(c=>/^(n|v|adj|adv|prep|pron|conj|phr|noun|verb|adjective|adverb)\.?(\s*[,/]\s*(n|v|adj|adv|noun|verb|adjective|adverb)\.?)*$/i.test(c)).length/k,ex:cells.filter(c=>c.split(/\s+/).length>=5&&!hasVi(c)).length/k};});
  const best=(key,excl)=>{let b=-1,bv=0.25;sc.forEach((s,i)=>{if(!excl.includes(i)&&s[key]>bv){bv=s[key];b=i;}});return b;};
  const pos=best('pos',[]);const en=best('en',[pos]);const vi=best('vi',[pos,en]);const ex=best('ex',[pos,en,vi]);
  return{en:en<0?0:en,vi:vi<0?(n>1?(en===0?1:0):-1):vi,pos,ex};
 },
 setExMap(k,v){this.exMap[k]=parseInt(v,10);this.buildCandidates();},
 buildCandidates(){
  const m=this.exMap,rows=this.exRows;const isHeader=r=>/^(stt|no\.?|#|từ vựng|tiếng anh|english|term|word|vocabulary)$/i.test((r[m.en]||'').trim())||/^(nghĩa|tiếng việt|vietnamese|meaning)$/i.test((r[m.vi]||'').trim());
  const seen=new Set();this.extracted=[];
  rows.forEach(r=>{if(isHeader(r))return;const tc=splitTermCell((r[m.en]||'').replace(/^\d+[.)]\s*/,''));const term=tc.term;if(!term||!/[a-z]/i.test(term)||term.length>60)return;
   let def=m.vi>=0?(r[m.vi]||'').trim():'';const pos=m.pos>=0?normPos(r[m.pos]):tc.pos;const note=m.ex>=0?(r[m.ex]||'').trim():'';
   if(def&&pos&&!/^\[/.test(def))def=`[${pos.split(', ')[0]}] ${def}`;
   const k=term.toLowerCase();const fdup=seen.has(k);seen.add(k);
   this.extracted.push({term,definition:def,pos,note,ipaUK:tc.ipa[0]||'',ipaUS:tc.ipa[1]||tc.ipa[0]||'',en:'',audio:{},fdup,checked:!fdup});});
  this.recheckDup();
 },
 extractParagraph(){
  const raw=$('ex-raw').value;const stop=new Set('because between through without another however although whether therefore something everything anything nothing someone everyone people should would could their there these those which while where before after during against within around about others really always usually become became important different following example government children'.split(' '));
  const seen=new Set();const words=(raw.match(/[A-Za-z][A-Za-z'-]{6,}/g)||[]).map(w=>w.toLowerCase().replace(/'s$/,'')).filter(w=>{if(seen.has(w)||stop.has(w))return false;seen.add(w);return true;}).slice(0,40);
  if(!words.length)return this.toast('Không tìm thấy từ phù hợp','error');
  this.exRows=words.map(w=>{const mm=raw.match(new RegExp(`[^.!?\\n]*\\b${escRe(w)}\\b[^.!?\\n]*[.!?]?`,'i'));return[w,'',mm?mm[0].trim():''];});
  this.exMap={en:0,vi:1,pos:-1,ex:2};this.buildCandidates();this.toast(`Tìm thấy ${words.length} từ — bấm "Bổ sung IPA & nghĩa" để điền nghĩa`,'success');
 },
 recheckDup(){
  const sel=$('ex-target');if(!sel)return;const set=this.sets.find(s=>s.id===sel.value);const pol=$('ex-policy').value;const have=new Set(set?set.cards.map(c=>c.term.toLowerCase()):[]);
  this.extracted.forEach(x=>{x.dup=have.has(x.term.toLowerCase());x.checked=x.fdup?false:x.dup?pol==='update':true;});this.renderEx();
 },
 renderEx(){
  const b=$('ex-body');if(!b)return;const E=this.extracted;
  $('ex-total').textContent=E.length;$('ex-new').textContent=E.filter(x=>!x.dup&&!x.fdup).length;$('ex-dup').textContent=E.filter(x=>x.dup).length;$('ex-fdup').textContent=E.filter(x=>x.fdup).length;
  const mp=$('ex-map');const n=this.exRows.length?this.exRows[0].length:0;
  if(mp){mp.classList.toggle('hidden',n<2);if(n>=2){const opt=(k,label,allowNone)=>`<label class="space-y-1"><span class="label">${label}</span><select class="input py-1.5 text-xs" data-ex-map="${esc(k)}">${allowNone?`<option value="-1" ${this.exMap[k]<0?'selected':''}>— Không —</option>`:''}${[...Array(n)].map((_,i)=>`<option value="${i}" ${this.exMap[k]===i?'selected':''}>Cột ${i+1}: ${esc((this.exRows.find(r=>r[i])||[])[i]||'').slice(0,18)}</option>`).join('')}</select></label>`;mp.innerHTML=opt('en','Cột tiếng Anh')+opt('vi','Cột tiếng Việt',true)+opt('pos','Cột từ loại',true)+opt('ex','Cột ví dụ',true);}}
  if(!E.length){b.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-slate-400 text-xs">Chưa có dữ liệu — tải file hoặc dán nội dung, app sẽ hiển thị thành 2 cột Anh | Việt để bạn duyệt.</td></tr>`;return;}
  const inp=(i,k,cls)=>`<input value="${esc(E[i][k]||'')}" data-ex-i="${i}" data-ex-k="${esc(k)}" class="w-full bg-transparent outline-none border-b border-transparent focus:border-brand-500 ${cls||''}">`;
  b.innerHTML=E.map((x,i)=>`<tr class="${x.dup?'bg-amber-500/5':x.fdup?'bg-slate-500/5 opacity-60':''}"><td class="p-2.5 text-center"><input type="checkbox" ${x.checked?'checked':''} data-ex-chk="${i}" class="w-4 h-4 accent-indigo-600"></td><td class="p-2.5">${inp(i,'term','font-semibold')}</td><td class="p-2.5">${inp(i,'definition')}${x.definition?'':'<span class="text-[10px] text-rose-500">Thiếu nghĩa</span>'}</td><td class="p-2.5">${inp(i,'pos','text-brand-600 text-xs')}</td><td class="p-2.5">${inp(i,'ipaUK','ipa text-xs')}</td><td class="p-2.5">${x.fdup?'<span class="chip bg-slate-500/15 text-slate-500">Trùng trong file</span>':x.dup?'<span class="chip bg-amber-500/15 text-amber-600">Đã có — bỏ qua</span>':'<span class="chip bg-emerald-500/15 text-emerald-600">Từ mới</span>'}</td></tr>`).join('');
 },
 toggleAllEx(on){this.extracted.forEach(x=>x.checked=on?(!x.dup&&!x.fdup):false);this.renderEx();},
 async lookupExtracted(){
  if(!this.extracted.length)this.parseRaw();const todo=this.extracted.filter(x=>!x.fdup&&(!x.definition||!x.ipaUK));if(!todo.length)return this.toast('Các từ đã đủ nghĩa và phiên âm');
  const btn=$('ex-lookup-btn');btn.disabled=true;let done=0;
  const work=async x=>{const res=await lookupWord(x.term);const ch={};res.groups.forEach(g=>{ch[g.pos]=new Set(g.vi.slice(0,3));});if(!x.definition)x.definition=defFromLookup(res,ch);if(!x.pos)x.pos=posFromLookup(res);x.ipaUK=x.ipaUK||res.ipaUK;x.ipaUS=x.ipaUS||res.ipaUS;x.en=enFromLookup(res);x.audio=res.audio||{};x.variants=res.variants||[];x.family=res.family;if(!x.note)x.note=res.example;done++;const m=$('ex-msg');if(m)m.textContent=`Đang tra… ${done}/${todo.length}`;};
  const q=[...todo];await Promise.all([0,1,2].map(async()=>{while(q.length)await work(q.shift());}));
  btn.disabled=false;const m=$('ex-msg');if(m)m.textContent='';this.renderEx();this.toast(`Đã bổ sung ${todo.length} từ`,'success');
 },
 importExtracted(){
  const pick=this.extracted.filter(x=>x.checked&&!x.fdup&&x.term.trim()&&x.definition.trim());
  if(!pick.length)return this.toast(this.extracted.some(x=>x.checked&&!x.definition.trim())?'Các từ đã chọn còn thiếu nghĩa — bấm "Bổ sung IPA & nghĩa"':'Chưa chọn từ nào','error');
  let set;const tv=$('ex-target').value;
  if(tv==='__NEW__'){const name=$('ex-newname').value.trim();if(!name){this.toast('Nhập tên học phần mới','error');$('ex-newname').focus();return;}set={id:uid('set'),preset:false,type:'topic',title:name,folder:$('ex-newfolder').value.trim(),category:'Tài liệu',level:'',description:'Nhập từ file PDF / Word',bestMatchTime:null,cards:[]};this.sets.unshift(set);}
  else set=this.sets.find(s=>s.id===tv);
  if(!set)return;let add=0,upd=0,skip=0;const pol=$('ex-policy').value;
  pick.forEach(x=>{const k=x.term.trim().toLowerCase();const ex=set.cards.find(c=>c.term.toLowerCase()===k);const loc=LOCAL_INDEX.get(k);
   if(ex){if(pol==='update'){ex.definition=x.definition;if(x.pos)ex.pos=x.pos;if(x.note)ex.note=x.note;if(x.ipaUK)ex.ipaUK=x.ipaUK;if(x.ipaUS)ex.ipaUS=x.ipaUS;upd++;}else skip++;}
   else{set.cards.push(normalizeCard({term:x.term.trim(),pos:x.pos,ipaUK:x.ipaUK||(loc&&loc.ipaUK)||'',ipaUS:x.ipaUS||(loc&&loc.ipaUS)||'',definition:x.definition.trim(),note:x.note||(loc&&loc.note)||'',en:x.en||'',audio:x.audio||{},variants:x.variants||(loc&&loc.variants)||[],family:x.family||(loc&&loc.family)||{}}));add++;}});
  set.updatedAt=Date.now();this.persist();this.closeModal();this.toast(`Đã thêm ${add} từ mới${upd?`, cập nhật ${upd}`:''}${skip?`, bỏ qua ${skip} từ đã có`:''} vào “${set.title}”`,'success');this.currentSetId=set.id;this.mode='list';this.go('study');
 },

 /* ---------- Cài đặt (API key AI) ---------- */
 aiKey(){try{return localStorage.getItem(AI_KEY_STORE)||'';}catch(e){return'';}},
 openSettings(){
  const k=this.aiKey();
  $('modal-root').innerHTML=`<div class="modal-wrap" role="dialog" aria-modal="true" aria-label="Cài đặt"><div class="modal-box sm:max-w-lg">
   <div class="modal-head"><h2 class="font-bold text-lg"><i class="fa-solid fa-gear mr-2 text-slate-400"></i>Cài đặt</h2><button type="button" class="btn-icon" aria-label="Đóng hộp thoại" onclick="app.closeModal()"><i class="fa-solid fa-xmark"></i></button></div>
   <div class="modal-body space-y-5">
    <div class="space-y-2"><div class="flex items-center gap-2">${ico('ai','w-7 h-7')}<h3 class="font-semibold">AI agent tra từ điển & lập kế hoạch</h3></div>
     <p class="text-sm text-slate-500">AI dùng Claude API, chỉ tìm trên <b>Cambridge</b> và <b>Oxford Learner's</b>, và luôn kèm link nguồn. Bạn cần một API key (tạo tại console.anthropic.com → API Keys). Mỗi lần tra tốn khoảng vài trăm đồng.</p>
     <label class="label">Claude API key</label><input id="set-key" type="password" autocomplete="off" class="input font-mono" value="${esc(k)}" placeholder="sk-ant-…">
     <label class="label">Mô hình</label><select id="set-model" class="input">${AI_MODELS.map(([v,l])=>`<option value="${v}" ${this.data.prefs.aiModel===v?'selected':''}>${l}</option>`).join('')}</select>
     <p class="text-[11px] text-slate-400"><i class="fa-solid fa-lock mr-1"></i>Key chỉ lưu trong trình duyệt của thiết bị này, không nằm trong file sao lưu và chỉ được gửi tới api.anthropic.com.</p>
     <div class="flex gap-2"><button class="btn-primary" onclick="app.saveSettings()">Lưu</button><button class="btn-soft" onclick="app.testAI()">Kiểm tra key</button>${k?`<button class="btn-soft text-rose-600" onclick="app.removeKey()">Xóa key</button>`:''}</div><p id="set-msg" class="text-sm"></p></div>
    <div class="space-y-2 border-t border-slate-200 dark:border-ink-line pt-4"><h3 class="font-semibold">Phát âm & âm thanh</h3>
     <div class="flex flex-wrap gap-2"><button class="btn-soft ${this.accent==='uk'?'ring-2 ring-brand-500':''}" onclick="app.setAccent('uk');app.openSettings()">Giọng UK</button><button class="btn-soft ${this.accent==='us'?'ring-2 ring-brand-500':''}" onclick="app.setAccent('us');app.openSettings()">Giọng US</button><button class="btn-soft" onclick="app.toggleSound();app.openSettings()">Hiệu ứng âm: ${this.data.prefs.sound?'Bật':'Tắt'}</button></div></div>
   </div></div></div>`;
 },
 saveSettings(){try{const v=$('set-key').value.trim();if(v)localStorage.setItem(AI_KEY_STORE,v);}catch(e){}this.data.prefs.aiModel=$('set-model').value;this.save();$('set-msg').innerHTML='<span class="text-emerald-600">Đã lưu.</span>';if(this.view==='ai')this.renderAI();},
 removeKey(){try{localStorage.removeItem(AI_KEY_STORE);}catch(e){}this.openSettings();this.toast('Đã xóa API key');},
 async testAI(){this.saveSettings();const m=$('set-msg');m.innerHTML='<span class="text-brand-600"><i class="fa-solid fa-spinner fa-spin"></i> Đang kiểm tra…</span>';try{await this.aiCall({system:'Reply with OK.',messages:[{role:'user',content:'ping'}],max_tokens:5});m.innerHTML='<span class="text-emerald-600"><i class="fa-solid fa-circle-check"></i> Key hoạt động!</span>';}catch(e){m.innerHTML=`<span class="text-rose-600">${esc(e.message)}</span>`;}},

 /* ---------- Gọi Claude API ---------- */
 async aiCall({system,messages,tools,max_tokens=1600}){
  const key=this.aiKey();if(!key)throw new Error('Chưa có API key — mở Cài đặt để thêm.');
  let msgs=[...messages];let content=[];
  for(let turn=0;turn<4;turn++){
   let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:migrateAiModel(this.data.prefs.aiModel),max_tokens,system,messages:msgs,...(tools?{tools}:{})})});}
   catch(e){throw new Error('Không kết nối được tới Claude API (kiểm tra mạng).');}
   const js=await r.json().catch(()=>({}));
   if(!r.ok){const msg=(js.error&&js.error.message)||r.statusText;throw new Error(r.status===401?'API key không hợp lệ.':r.status===429?'Đang bị giới hạn tốc độ — thử lại sau ít phút.':r.status===400&&/credit/i.test(msg)?'Tài khoản API hết tín dụng.':`Lỗi API (${r.status}): ${msg}`);}
   content=content.concat(js.content||[]);
   if(js.stop_reason==='pause_turn'){msgs=[...messages,{role:'assistant',content:js.content}];continue;}
   break;
  }
  return content;
 },

 /* ---------- AI agent tra từ điển ---------- */
 AI_SYS:`You are "Linh&Lâm Dictionary Agent", a dictionary assistant for Vietnamese learners of English.
STRICT RULES:
1. Always call the web_search tool first. Base EVERY fact (meanings, IPA, CEFR level, word family, examples) ONLY on pages from dictionary.cambridge.org or oxfordlearnersdictionaries.com. Never answer from memory.
2. If neither dictionary has the word/phrase, say so in Vietnamese ("Không tìm thấy trong Cambridge/Oxford") and do not invent anything.
3. Write the explanation in Vietnamese; keep English definitions and examples in English. Be concise (max ~150 words of prose). Mention which dictionary each key fact comes from.
4. If the user asks a question (e.g. differences between words, usage), answer it with the same sourcing rules.
5. End with exactly one fenced \`\`\`json block for the main word (omit only if nothing was found):
{"term":"","ipa_uk":"","ipa_us":"","cefr":"","senses":[{"pos":"n|v|adj|adv|phr|...","vi":"nghĩa tiếng Việt ngắn gọn","en":"definition as given by the dictionary","example":"example sentence from the dictionary"}],"family":{"n":"","v":"","adj":"","adv":""},"sources":["exact dictionary page URLs you used"]}
Max 4 senses, most common first. For "vi" use the Cambridge English–Vietnamese translation when available; otherwise translate the dictionary definition faithfully.`,
 aiPanelHtml(where){
  const has=!!this.hasAI();const id='ai-q-'+where;
  return`<div class="space-y-4">
   <div class="flex items-center gap-3">${ico('ai','w-10 h-10')}<div><h3 class="font-bold">AI agent tra Oxford / Cambridge</h3><p class="text-xs text-slate-500">Chỉ tìm trong 2 từ điển uy tín, luôn ghi nguồn có link. Có thể hỏi cả câu, VD: “phân biệt affect và effect”.</p></div></div>
   ${this.gemKey()||this.aiKey()?'':`<div class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200 space-y-2"><p><i class="fa-solid fa-key mr-1"></i>Dán <b>Gemini API key</b> (<a class="underline font-semibold" target="_blank" rel="noopener noreferrer" href="https://aistudio.google.com/apikey">lấy tại aistudio.google.com/apikey</a>) để AI Agent tra cứu & trả lời trực tiếp trên web:</p><div class="flex gap-2"><input id="inline-dict-gkey-${esc(where)}" type="password" class="input py-1.5 px-2.5 text-xs font-mono flex-1" placeholder="AIzaSy..." data-enter-act="quick-save-gem"><button type="button" class="btn-primary text-xs py-1.5" data-act="quick-save-gem" data-inp="inline-dict-gkey-${esc(where)}">Kết nối Gemini</button></div><p class="text-xs">Chưa có key? Bạn vẫn tra nhanh được bằng nút <b>Tra nhanh (không AI)</b> bên dưới.</p></div>`}
   <div class="flex gap-2"><input id="${esc(id)}" class="input text-base py-2.5" placeholder="Nhập từ, cụm từ hoặc câu hỏi…" data-enter-act="ai-lookup" data-where="${esc(where)}" autocomplete="off" autocapitalize="off"><button type="button" class="btn-primary whitespace-nowrap" ${has?'':'disabled'} data-act="ai-lookup" data-where="${esc(where)}">${ico('ai','w-5 h-5')}Hỏi AI</button></div>
   <div class="flex flex-wrap gap-2 items-center"><button type="button" class="btn-soft text-xs py-1.5" data-act="quick-lookup" data-where="${esc(where)}"><i class="fa-solid fa-bolt"></i>Tra nhanh (không AI)</button>${where==='page'&&(this.data.prefs.aiHistory||[]).length?`<span class="text-xs text-slate-400">Gần đây:</span>${this.data.prefs.aiHistory.slice(0,8).map(h=>`<button type="button" class="chip bg-slate-500/10 text-slate-600 dark:text-slate-300 hover:bg-brand-500/20" data-act="ai-history" data-where="${esc(where)}" data-q="${esc(h)}">${esc(h)}</button>`).join('')}`:''}</div>
   <div id="ai-out-${esc(where)}"></div></div>`;
 },
 renderAI(){
  $('view-ai').innerHTML=`<div class="max-w-3xl mx-auto space-y-4"><div class="card p-4 sm:p-6">${this.aiPanelHtml('page')}</div></div>`;
  if(this.aiLast&&this.aiLast.where==='page')$('ai-out-page').innerHTML=this.aiResultHtml(this.aiLast,'page');
 },
 async aiLookup(where){
  const q=($('ai-q-'+where)||{}).value;if(!q||!q.trim()||this.aiBusy)return;const query=q.trim();const out=$('ai-out-'+where);
  this.aiBusy=true;out.innerHTML=`<div class="card p-4 text-sm text-brand-600"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>AI đang tìm trong Cambridge & Oxford cho “${esc(query)}”…</div>`;
  try{
   const content=await this.aiCall({system:this.AI_SYS,messages:[{role:'user',content:query}],tools:[{type:'web_search_20250305',name:'web_search',max_uses:4,allowed_domains:AI_DOMAINS}],max_tokens:1800});
   let text='';const cites=new Map();const consulted=new Map();
   content.forEach(b=>{if(b.type==='text'){text+=b.text;(b.citations||[]).forEach(c=>{if(c.url)cites.set(c.url,c.title||c.url);});}
    if(b.type==='web_search_tool_result'&&Array.isArray(b.content))b.content.forEach(r=>{if(r.url)consulted.set(r.url,r.title||r.url);});});
   let data=null;const m=text.match(/```json\s*([\s\S]*?)```/);if(m){try{data=JSON.parse(m[1]);}catch(e){}text=text.replace(m[0],'').trim();}
   const okDomain=u=>{try{const h=new URL(u).hostname;return AI_DOMAINS.some(d=>h===d||h.endsWith('.'+d));}catch(e){return false;}};
   if(data&&Array.isArray(data.sources))data.sources.forEach(u=>{if(okDomain(u)&&!cites.has(u))cites.set(u,consulted.get(u)||u);});
   const sources=[...cites.entries()].filter(([u])=>okDomain(u));
   if(!sources.length)consulted.forEach((t,u)=>{if(okDomain(u))sources.push([u,t]);});
   this.aiLast={where,query,text,data,sources};
   const h=this.data.prefs.aiHistory||[];this.data.prefs.aiHistory=[query,...h.filter(x=>x!==query)].slice(0,12);this.save();
   out.innerHTML=this.aiResultHtml(this.aiLast,where);
  }catch(e){out.innerHTML=`<div class="rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 p-3 text-sm">${esc(e.message)}</div>`;}
  finally{this.aiBusy=false;}
 },
 aiResultHtml(r,where){
  const d=r.data;
  const safeSources=(r.sources||[]).map(([u,t])=>[safeHttpUrl(u),t]).filter(([u])=>!!u);
  const verified=safeSources.length>0;
  const card=d&&d.term?`<div class="rounded-xl border border-slate-200 dark:border-ink-line p-4 space-y-3">
   <div class="flex flex-wrap items-center gap-2"><h3 class="text-2xl font-extrabold">${esc(d.term)}</h3>${d.cefr?`<span class="chip text-white ${LEVEL_COLOR[d.cefr]||'bg-slate-500'}">${esc(d.cefr)}</span>`:''}</div>
   <div class="flex flex-wrap gap-2">${['uk','us'].map(a=>d['ipa_'+a]?`<button type="button" data-act="ai-say" data-term="${esc(d.term)}" data-acc="${esc(a)}" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white text-sm"><span class="text-[10px] font-bold opacity-60">${a.toUpperCase()}</span><span class="ipa">${esc(d['ipa_'+a])}</span><i class="fa-solid fa-volume-high text-xs"></i></button>`:'').join('')}</div>
   <div class="space-y-2.5">${(d.senses||[]).map(s=>`<div class="text-sm"><div class="flex gap-2 items-start"><span class="chip ${posColor(s.pos)} mt-0.5">${esc(s.pos||'')}</span><b>${esc(s.vi||'')}</b></div>${s.en?`<p class="text-slate-500 text-xs mt-0.5 ml-1">${esc(s.en)}</p>`:''}${s.example?`<p class="italic text-xs mt-0.5 ml-1">“${esc(s.example)}”</p>`:''}</div>`).join('')}</div>
   ${d.family?this.familyHtml(d.family):''}
   ${verified?`<div class="flex flex-wrap gap-2 pt-1">${where==='editor'?`<button type="button" class="btn-primary text-xs" onclick="app.aiToEditor()"><i class="fa-solid fa-plus"></i>Đưa vào danh sách từ</button>`:`<select id="ai-target" class="input py-1.5 text-xs w-auto max-w-[14rem]">${this.sets.filter(s=>!s.preset).map(s=>`<option value="${esc(s.id)}">${esc(s.title)}</option>`).join('')}<option value="__NEW__">+ Học phần mới “Tra từ AI”</option></select><button type="button" class="btn-primary text-xs" onclick="app.aiAddToSet()"><i class="fa-solid fa-plus"></i>Thêm vào học phần</button>`}</div>`:''}
  </div>`:'';
  return`<div class="card p-4 sm:p-5 space-y-4">
   ${verified?'':`<div class="rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-200 p-3 text-sm"><i class="fa-solid fa-triangle-exclamation mr-1"></i>AI không trích được nguồn xác thực từ Cambridge/Oxford cho câu này — không tự chế link nguồn. Hãy kiểm tra chính tả hoặc mở trực tiếp: <a class="underline" target="_blank" rel="noopener noreferrer" href="${esc(safeHttpUrl(cambridgeUrl(r.query)))}">Cambridge</a> · <a class="underline" target="_blank" rel="noopener noreferrer" href="${esc(safeHttpUrl(oxfordUrl(r.query)))}">Oxford</a></div>`}
   ${r.text?`<div class="text-sm leading-relaxed">${mdLite(r.text)}</div>`:''}
   ${card}
   <div class="border-t border-slate-100 dark:border-ink-line pt-3"><p class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1.5">Nguồn</p>${verified?`<ol class="list-decimal pl-5 space-y-1 text-sm">${safeSources.map(([u,t])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="text-brand-600 dark:text-brand-400 hover:underline break-all">${esc(t)}</a> <span class="text-xs text-slate-400">— ${esc(new URL(u).hostname.replace('www.',''))}</span></li>`).join('')}</ol>`:'<p class="text-sm text-slate-500">Không có nguồn hợp lệ.</p>'}</div>
  </div>`;
 },
 clearEmptyRows(){[...document.querySelectorAll('#ed-rows .ed-row')].filter(r=>!r.querySelector('.f-term').value.trim()&&!r.querySelector('.f-def').value.trim()).forEach(r=>this.removeRow(r.dataset.id));},
 aiSay(term,acc){const c={term,audio:{},id:'tmp'};this.playCardAudio(c,acc);},
 aiCardData(){const d=this.aiLast&&this.aiLast.data;if(!d||!d.term)return null;const senses=(d.senses||[]).filter(s=>s.vi||s.en);const loc=LOCAL_INDEX.get(d.term.toLowerCase());
  return{term:d.term,pos:[...new Set(senses.map(s=>normPos(s.pos)).filter(Boolean))].join(', '),ipaUK:d.ipa_uk||'',ipaUS:d.ipa_us||d.ipa_uk||'',definition:senses.map(s=>`[${normPos(s.pos)||'?'}] ${s.vi||s.en}`).join('; '),en:senses.filter(s=>s.en).map(s=>`[${normPos(s.pos)}] ${s.en}`).join('; '),note:(senses.find(s=>s.example)||{}).example||'',family:Object.assign({n:'',v:'',adj:'',adv:''},d.family||{}),variants:(loc&&loc.variants)||[]};},
 aiToEditor(){const c=this.aiCardData();if(!c)return;this.clearEmptyRows();const id=this.addRow(c);this.setEdTab('manual');this.toast(`Đã thêm “${c.term}” vào danh sách — nhớ bấm Lưu`,'success');setTimeout(()=>{const r=this.rowEl(id);if(r)r.scrollIntoView({behavior:'smooth',block:'center'});},80);},
 aiAddToSet(){const c=this.aiCardData();if(!c)return;let tv=$('ai-target').value;let set;
  if(tv==='__NEW__'){set=this.sets.find(s=>!s.preset&&s.title==='Tra từ AI');if(!set){set={id:uid('set'),preset:false,type:'topic',title:'Tra từ AI',folder:'Tra cứu',category:'Tra cứu',level:'',description:'Từ tra bằng AI agent (Cambridge/Oxford)',bestMatchTime:null,cards:[]};this.sets.unshift(set);}}else set=this.sets.find(s=>s.id===tv);
  if(set.cards.some(x=>x.term.toLowerCase()===c.term.toLowerCase()))return this.toast(`“${c.term}” đã có trong “${set.title}” — bỏ qua`);
  set.cards.push(normalizeCard(c));set.updatedAt=Date.now();this.persist();this.toast(`Đã thêm “${c.term}” vào “${set.title}”`,'success');},
 async quickLookup(where){
  const q=($('ai-q-'+where)||{}).value;if(!q||!q.trim())return;const out=$('ai-out-'+where);out.innerHTML=`<div class="card p-4 text-sm text-brand-600"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Đang tra…</div>`;
  const res=await lookupWord(q.trim());const ch={};res.groups.forEach(g=>{ch[g.pos]=new Set(g.vi.slice(0,3));});
  const c={term:res.term,pos:posFromLookup(res),ipaUK:res.ipaUK,ipaUS:res.ipaUS,definition:defFromLookup(res,ch),en:enFromLookup(res),note:res.example,family:res.family||{},variants:res.variants||[]};
  this.aiLast={where,query:q.trim(),text:'',sources:[],data:null,quick:c};
  out.innerHTML=`<div class="card p-4 space-y-3"><div class="flex flex-wrap items-center gap-2"><h3 class="text-2xl font-extrabold">${esc(c.term)}</h3><span class="chip bg-slate-500/10 text-slate-500">Tra nhanh — không phải AI</span></div>
   <div class="flex flex-wrap gap-2">${['uk','us'].map(a=>`<button type="button" data-act="ai-say" data-term="${esc(c.term)}" data-acc="${esc(a)}" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white text-sm"><span class="text-[10px] font-bold opacity-60">${a.toUpperCase()}</span><span class="ipa">${esc((a==='uk'?c.ipaUK:c.ipaUS)||'—')}</span><i class="fa-solid fa-volume-high text-xs"></i></button>`).join('')}</div>
   <div class="space-y-1.5 text-sm">${parseSenses(c.definition).map(s=>`<div class="flex gap-2"><span class="chip ${posColor(s.pos)}">${esc(s.pos)}</span><span>${esc(s.text)}</span></div>`).join('')||'<p class="text-slate-500">Không tìm thấy.</p>'}</div>
   <p class="text-xs text-slate-500">Nguồn: ${esc(res.source.join(' + ')||'—')} · Đối chiếu: <a class="text-brand-600 underline" target="_blank" rel="noopener noreferrer" href="${esc(safeHttpUrl(cambridgeUrl(c.term)))}">Cambridge</a> · <a class="text-brand-600 underline" target="_blank" rel="noopener noreferrer" href="${esc(safeHttpUrl(oxfordUrl(c.term)))}">Oxford</a></p>
   ${where==='editor'&&c.definition?`<button class="btn-primary text-xs" onclick="app.quickToEditor()"><i class="fa-solid fa-plus"></i>Đưa vào danh sách từ</button>`:''}</div>`;
 },
 quickToEditor(){const c=this.aiLast&&this.aiLast.quick;if(!c)return;this.clearEmptyRows();this.addRow(c);this.setEdTab('manual');this.toast(`Đã thêm “${c.term}” — nhớ bấm Lưu`,'success');},

 /* ---------- Kế hoạch học cá nhân ---------- */
 computePlan(p){
  const i0=LEVELS.indexOf(p.from),i1=Math.max(i0,LEVELS.indexOf(p.to));const lv=LEVELS.slice(i0,i1+1);const topics=p.topics&&p.topics.length?p.topics:TOPIC_META.map(t=>t.key);
  const order=s=>LEVELS.indexOf(s.level)*100+(s.type==='topic'?topics.indexOf(s.topic):50);
  const sets=this.sets.filter(s=>s.preset&&lv.includes(s.level)&&(s.type==='topic'?topics.includes(s.topic):p.extras!==false)).sort((a,b)=>order(a)-order(b));
  const extraMine=p.includeMine?this.sets.filter(s=>!s.preset):[];
  const all=[...extraMine,...sets];const todo=all.map(s=>({s,left:s.cards.filter(c=>!c.srs.seen).length,total:s.cards.length})).filter(x=>x.left>0);
  const totalNew=todo.reduce((a,x)=>a+x.left,0),totalWords=all.reduce((a,s)=>a+s.cards.length,0);
  const perDay=Math.max(5,Math.min(40,Math.round(p.minutes/2.5)));const days=Math.max(1,Math.min(7,p.days));
  const studyDays=Math.ceil(totalNew/perDay),weeks=Math.ceil(studyDays/days);
  let need=null,feasible=true,daysLeft=null;
  if(p.date){daysLeft=Math.max(1,Math.ceil((new Date(p.date+'T23:59:59').getTime()-Date.now())/DAY));const sd=Math.max(1,Math.floor(daysLeft*days/7));need=Math.ceil(totalNew/sd);feasible=need<=perDay;}
  const cap=perDay*days;const sched=[];let wk={n:1,items:[],used:0};
  todo.forEach(x=>{let left=x.left;while(left>0){const take=Math.min(left,cap-wk.used);wk.items.push({s:x.s,n:take});wk.used+=take;left-=take;if(wk.used>=cap){sched.push(wk);wk={n:sched.length+1,items:[],used:0};}}});
  if(wk.items.length)sched.push(wk);
  const split={review:Math.round(p.minutes*0.3),newW:Math.round(p.minutes*0.4),game:Math.round(p.minutes*0.15),speak:p.minutes-Math.round(p.minutes*0.3)-Math.round(p.minutes*0.4)-Math.round(p.minutes*0.15)};
  return{perDay,days,totalNew,totalWords,studyDays,weeks,need,feasible,daysLeft,sched,today:todo[0]||null,split,lv};
 },
 renderPlan(){
  const p=this.data.prefs.plan;
  if(!p||this.planEditing)return this.renderPlanForm(p);
  const c=this.computePlan(p);const d=this.dayStat(dayKey());const due=this.allCards().filter(isDue).length;
  const bar=(v,max,col)=>`<div class="h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden"><div class="h-full rounded-full ${col}" style="width:${Math.min(100,max?v/max*100:0)}%"></div></div>`;
  const goalTxt={ielts:'IELTS',toeic:'TOEIC',communication:'Giao tiếp',academic:'Học thuật / chuyên ngành',school:'Thi ở trường'}[p.goal]||p.goal;
  $('view-plan').innerHTML=`<div class="max-w-3xl mx-auto space-y-4">
   <div class="flex items-center justify-between gap-3"><div class="flex items-center gap-3">${ico('plan','w-11 h-11')}<div><h1 class="text-xl sm:text-2xl font-bold">Kế hoạch học của bạn</h1><p class="text-sm text-slate-500">${levelChip(p.from)} → ${levelChip(p.to)} · ${esc(goalTxt)} · ${p.minutes} phút/ngày · ${p.days} ngày/tuần</p></div></div><button class="btn-soft" onclick="app.planEditing=true;app.renderPlan()"><i class="fa-solid fa-pen"></i><span class="hidden sm:inline">Sửa</span></button></div>
   <div class="card p-4 sm:p-5 space-y-4"><h2 class="font-semibold flex items-center gap-2">${ico('fire','w-6 h-6')}Hôm nay</h2>
    <div class="grid sm:grid-cols-2 gap-4 text-sm">
     <div class="space-y-1.5"><div class="flex justify-between"><span>Ôn từ đến hạn</span><b>${d.r>=due&&due===0?'Xong ✓':`${due} từ`}</b></div>${bar(due?0:1,1,'bg-amber-500')}</div>
     <div class="space-y-1.5"><div class="flex justify-between"><span>Từ mới</span><b>${d.nw}/${c.perDay}</b></div>${bar(d.nw,c.perDay,'bg-brand-500')}</div>
     <div class="space-y-1.5"><div class="flex justify-between"><span>Lượt luyện phát âm</span><b>${d.pron||0}/10</b></div>${bar(d.pron||0,10,'bg-rose-500')}</div>
     <div class="space-y-1.5"><div class="flex justify-between"><span>Tổng lượt ôn hôm nay</span><b>${d.r}</b></div>${bar(d.r,c.perDay*3,'bg-emerald-500')}</div>
    </div>
    <ol class="space-y-2 text-sm">
     <li class="flex items-center gap-3">${ico('review','w-7 h-7')}<div class="flex-1"><b>${c.split.review} phút</b> — Ôn các từ đến hạn (lặp lại ngắt quãng)</div><button class="btn-soft text-xs py-1.5" onclick="app.startReview()">Bắt đầu</button></li>
     <li class="flex items-center gap-3">${ico('flashcards','w-7 h-7')}<div class="flex-1 min-w-0"><b>${c.split.newW} phút</b> — Học <b>${c.perDay}</b> từ mới${c.today?`: <span class="truncate">${esc(c.today.s.title)} ${esc(c.today.s.level||'')}</span>`:''}</div>${c.today?`<button type="button" class="btn-primary text-xs py-1.5" data-act="open-set" data-id="${esc(c.today.s.id)}">Học</button>`:''}</li>
     <li class="flex items-center gap-3">${ico('cloze','w-7 h-7')}<div class="flex-1"><b>${c.split.game} phút</b> — Củng cố bằng Đục lỗ / Đoán từ với bộ vừa học</div>${c.today?`<button type="button" class="btn-soft text-xs py-1.5" data-act="open-set-mode" data-id="${esc(c.today.s.id)}" data-mode="cloze">Chơi</button>`:''}</li>
     <li class="flex items-center gap-3">${ico('speak','w-7 h-7')}<div class="flex-1"><b>${c.split.speak} phút</b> — Luyện nói 10 từ với Phát âm AI</div>${c.today?`<button type="button" class="btn-soft text-xs py-1.5" data-act="open-set-mode" data-id="${esc(c.today.s.id)}" data-mode="speak">Nói</button>`:''}</li>
    </ol></div>
   <div class="card p-4 sm:p-5 space-y-3"><h2 class="font-semibold flex items-center gap-2">${ico('trophy','w-6 h-6')}Lộ trình</h2>
    <p class="text-sm">Còn <b>${c.totalNew}</b> từ mới / ${c.totalWords} từ trong lộ trình. Với <b>${c.perDay} từ/ngày</b>, bạn cần khoảng <b>${c.studyDays} buổi ≈ ${c.weeks} tuần</b>.</p>
    ${p.date?(c.feasible?`<p class="text-sm text-emerald-600"><i class="fa-solid fa-circle-check mr-1"></i>Kịp mục tiêu ${new Date(p.date).toLocaleDateString('vi-VN')} (còn ${c.daysLeft} ngày, cần ${c.need} từ/buổi).</p>`:`<p class="text-sm text-rose-600"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Chưa kịp mục tiêu ${new Date(p.date).toLocaleDateString('vi-VN')}: cần <b>${c.need} từ/buổi</b> (khoảng ${c.need*2.5|0} phút/ngày) — hãy tăng thời gian, thêm ngày học, hoặc bớt chủ đề.</p>`):''}
    <div class="space-y-2 max-h-96 overflow-y-auto pr-1">${c.sched.slice(0,16).map(w=>`<div class="rounded-xl bg-slate-50 dark:bg-white/5 p-3"><p class="text-xs font-semibold text-slate-500 mb-1.5">Tuần ${w.n}</p><div class="flex flex-wrap gap-1.5">${w.items.map(it=>`<button type="button" data-act="open-set" data-id="${esc(it.s.id)}" class="chip bg-white dark:bg-ink-card border border-slate-200 dark:border-ink-line py-1 hover:border-brand-400">${ico(it.s.icon||'mine','w-4 h-4')}${esc(it.s.title)} ${esc(it.s.level||'')} · ${it.n}</button>`).join('')}</div></div>`).join('')}${c.sched.length>16?`<p class="text-xs text-slate-400">… và ${c.sched.length-16} tuần nữa</p>`:''}</div></div>
   <div class="card p-4 sm:p-5 space-y-3"><div class="flex items-center justify-between gap-2"><h2 class="font-semibold flex items-center gap-2">${ico('ai','w-6 h-6')}Lời khuyên từ AI</h2><button class="btn-soft text-xs py-1.5" ${this.hasAI()?'':'disabled'} onclick="app.aiPlanAdvice()">Nhờ AI phân tích</button></div>
    <div id="plan-ai" class="text-sm text-slate-600 dark:text-slate-300">${this.data.prefs.planAdvice?mdLite(this.data.prefs.planAdvice):(this.hasAI()?'AI sẽ đọc thống kê học tập (từ hay sai, điểm phát âm, độ chắc theo trình độ) và đề xuất điều chỉnh kế hoạch.':'Thêm Gemini API key (miễn phí) trong <button class="underline" onclick="app.openSettings(\'ai\')">Cài đặt</button> để nhận lời khuyên cá nhân hóa.')}</div></div>
  </div>`;
 },
 renderPlanForm(p){
  p=p||{from:'A2',to:'B2',goal:'ielts',minutes:30,days:6,date:'',topics:TOPIC_META.map(t=>t.key),extras:true,includeMine:true};
  const all=this.allCards();const learnedBy=LEVELS.map(l=>{const cs=this.sets.filter(s=>s.preset&&s.level===l).flatMap(s=>s.cards);return cs.length?cs.filter(c=>cardState(c)==='mastered'||cardState(c)==='familiar').length/cs.length:0;});
  const sug=LEVELS[Math.max(0,learnedBy.findIndex(x=>x<0.6))]||'C2';
  $('view-plan').innerHTML=`<div class="max-w-2xl mx-auto space-y-4"><div class="flex items-center gap-3">${ico('plan','w-11 h-11')}<div><h1 class="text-xl sm:text-2xl font-bold">Lập kế hoạch học</h1><p class="text-sm text-slate-500">Trả lời vài câu, app tính số từ mỗi ngày và lộ trình theo tuần.</p></div></div>
   <div class="card p-4 sm:p-6 space-y-4">
    <div class="grid grid-cols-2 gap-3"><label><span class="label">Trình độ hiện tại</span><select id="pl-from" class="input">${LEVELS.map(l=>`<option ${p.from===l?'selected':''}>${l}</option>`).join('')}</select></label><label><span class="label">Mục tiêu</span><select id="pl-to" class="input">${LEVELS.map(l=>`<option ${p.to===l?'selected':''}>${l}</option>`).join('')}</select></label></div>
    ${all.some(c=>c.srs.seen)?`<p class="text-xs text-slate-500"><i class="fa-solid fa-lightbulb text-amber-500 mr-1"></i>Theo dữ liệu học của bạn, nên bắt đầu từ <b>${sug}</b>.</p>`:''}
    <label class="block"><span class="label">Bạn học để</span><select id="pl-goal" class="input">${[['ielts','Thi IELTS'],['toeic','Thi TOEIC'],['school','Thi ở trường / đại học'],['academic','Học thuật / chuyên ngành'],['communication','Giao tiếp hằng ngày']].map(([v,l])=>`<option value="${v}" ${p.goal===v?'selected':''}>${l}</option>`).join('')}</select></label>
    <div class="grid grid-cols-2 gap-3"><label><span class="label">Phút mỗi ngày</span><input id="pl-min" type="number" min="10" max="120" step="5" value="${p.minutes}" class="input"></label><label><span class="label">Ngày học / tuần</span><input id="pl-days" type="number" min="1" max="7" value="${p.days}" class="input"></label></div>
    <label class="block"><span class="label">Hạn mục tiêu (không bắt buộc)</span><input id="pl-date" type="date" value="${esc(p.date||'')}" class="input"></label>
    <div><span class="label">Chủ đề quan tâm</span><div class="flex flex-wrap gap-1.5">${TOPIC_META.map(t=>`<label class="chip bg-slate-500/10 py-1.5 px-2.5 cursor-pointer has-[:checked]:bg-brand-600 has-[:checked]:text-white"><input type="checkbox" class="hidden pl-topic" value="${t.key}" ${p.topics.includes(t.key)?'checked':''}>${ico(t.key,'w-4 h-4')}${esc(t.title)}</label>`).join('')}</div></div>
    <label class="flex items-center gap-2 text-sm"><input id="pl-extras" type="checkbox" class="w-4 h-4 accent-indigo-600" ${p.extras!==false?'checked':''}>Gồm các bộ Word family & Phát âm</label>
    <label class="flex items-center gap-2 text-sm"><input id="pl-mine" type="checkbox" class="w-4 h-4 accent-indigo-600" ${p.includeMine?'checked':''}>Ưu tiên học phần của tôi trước</label>
    <div class="flex gap-2 pt-2"><button class="btn-primary" onclick="app.savePlan()">${ico('sparkles','w-5 h-5')}Tạo kế hoạch</button>${this.data.prefs.plan?`<button class="btn-soft" onclick="app.planEditing=false;app.renderPlan()">Hủy</button>`:''}</div>
   </div></div>`;
 },
 savePlan(){
  const v=id=>$(id).value;const p={from:v('pl-from'),to:v('pl-to'),goal:v('pl-goal'),minutes:Math.max(10,Math.min(120,parseInt(v('pl-min'),10)||30)),days:Math.max(1,Math.min(7,parseInt(v('pl-days'),10)||6)),date:v('pl-date'),topics:[...document.querySelectorAll('.pl-topic:checked')].map(x=>x.value),extras:$('pl-extras').checked,includeMine:$('pl-mine').checked};
  if(LEVELS.indexOf(p.to)<LEVELS.indexOf(p.from))p.to=p.from;if(!p.topics.length)return this.toast('Chọn ít nhất 1 chủ đề','error');
  this.data.prefs.plan=p;this.data.prefs.planAdvice='';this.planEditing=false;this.save();this.renderPlan();this.toast('Đã tạo kế hoạch học','success');
 },
 async aiPlanAdvice(){
  const el=$('plan-ai');el.innerHTML='<span class="text-brand-600"><i class="fa-solid fa-spinner fa-spin mr-1"></i>AI đang phân tích…</span>';
  const p=this.data.prefs.plan,c=this.computePlan(p),all=this.allCards(),seen=all.filter(x=>x.srs.seen);
  const last14=[];for(let i=13;i>=0;i--){const dd=new Date();dd.setDate(dd.getDate()-i);const x=this.dayStat(dayKey(dd));last14.push({d:dayKey(dd),reviews:x.r||0,correct:x.ok||0,wrong:x.bad||0,newWords:x.nw||0,speaking:x.pron||0});}
  const weak=seen.filter(x=>x.srs.wrong>0).sort((a,b)=>b.srs.wrong-a.srs.wrong).slice(0,12).map(x=>x.term);
  const badPron=all.filter(x=>x.pron.tries&&x.pron.best<75).slice(0,10).map(x=>`${x.term}:${x.pron.best}`);
  const byLevel=LEVELS.map(l=>{const cs=this.sets.filter(s=>s.level===l).flatMap(s=>s.cards);return`${l}: ${cs.filter(x=>x.srs.seen).length}/${cs.length} learned, strength ${cs.length?Math.round(cs.reduce((a,x)=>a+strength(x),0)/cs.length*100):0}%`;});
  const summary={plan:p,computed:{newPerDay:c.perDay,remainingNew:c.totalNew,weeksNeeded:c.weeks,neededPerDayForDeadline:c.need,feasible:c.feasible},dueToday:all.filter(isDue).length,streakDays:this.streak(),last14,byLevel,weakWords:weak,lowPronunciation:badPron};
  try{const SYSP='Bạn là huấn luyện viên học từ vựng tiếng Anh cho người Việt. Dựa CHỈ trên dữ liệu JSON được cung cấp (không bịa số liệu), đưa ra nhận xét và điều chỉnh kế hoạch cụ thể, thực tế. Trả lời bằng tiếng Việt, tối đa 200 từ, dạng gạch đầu dòng: 1) Nhận xét nhanh tiến độ; 2) Điều chỉnh số từ/ngày hoặc thời gian; 3) Từ/kỹ năng cần ưu tiên tuần này (nêu tên từ cụ thể nếu có); 4) Một mẹo ghi nhớ phù hợp mục tiêu.';
   const t=(await this.aiAsk(SYSP,JSON.stringify(summary),900)).trim();this.data.prefs.planAdvice=t;this.save();el.innerHTML=mdLite(t)+'<p class="text-[11px] text-slate-400 mt-2">Lời khuyên do AI tạo từ thống kê học của bạn.</p>';}
  catch(e){el.innerHTML=e&&e.cancel?(this.data.prefs.planAdvice?mdLite(this.data.prefs.planAdvice):'Đã hủy — bấm lại khi bạn sẵn sàng.'):`<span class="text-rose-600">${esc(e.message)}</span>`;}
 }
});




/* =====================================================================
 * v5: biểu tượng cho mọi nút · đăng nhập & tự đồng bộ đa thiết bị (Firebase)
 *     · lưu trữ gọn (chỉ lưu tiến độ) · cải tiến trải nghiệm
 * ---------------------------------------------------------------------
 * ĐỂ BẬT ĐỒNG BỘ CHO MỌI THIẾT BỊ: dán cấu hình Firebase của bạn vào dòng
 * dưới đây (xem hướng dẫn trong app: Cài đặt → Đồng bộ tài khoản).
 * ===================================================================== */
const FIREBASE_CONFIG = {"apiKey":"AIzaSyAaD09blytt8uA-0wd4t4raTYGZl5dVG7c","authDomain":"linhlam-4061c.firebaseapp.com","projectId":"linhlam-4061c","storageBucket":"linhlam-4061c.firebasestorage.app","messagingSenderId":"648902036284","appId":"1:648902036284:web:6c7c7f7bca1fcb30506c39"};

const STORE5='linhlam_vocab_v5',FB_CFG_STORE='linhlam_fb_config',SKIP_LOGIN='linhlam_skip_login',DEVICE_STORE='linhlam_device';
const FB_VER='10.12.2';
const FB_RULES=`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isOwner(uid) {
      return request.auth != null && request.auth.uid == uid;
    }
    function isValidUserPayload(data) {
      return data.keys().hasOnly(['blob', 'updatedAt', 'by', 'email', 'v'])
        && data.blob is string && data.blob.size() > 0 && data.blob.size() <= 960000
        && (data.updatedAt is int || data.updatedAt is float)
        && data.by is string && data.by.size() > 0 && data.by.size() <= 128
        && data.email is string && data.email.size() <= 320
        && data.v is int && data.v >= 5 && data.v <= 10;
    }
    match /users/{uid} {
      allow read, delete: if isOwner(uid);
      allow create, update: if isOwner(uid) && isValidUserPayload(request.resource.data);
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}`;

/* ---------- Biểu tượng hình ảnh cho mọi nút (tự thay icon cũ) ---------- */
const FA_MAP={'fa-volume-high':'pron','fa-plus':'plus','fa-book-open':'openbook','fa-microphone':'speak','fa-circle-check':'ok','fa-xmark':'close','fa-triangle-exclamation':'warn','fa-lightbulb':'idea','fa-file-import':'import','fa-bolt':'match','fa-rotate-right':'redo','fa-rotate':'review','fa-wand-magic-sparkles':'wand','fa-upload':'upload','fa-trash-can':'trash','fa-pen':'pencil','fa-highlighter':'crayon','fa-gear':'gear','fa-floppy-disk':'save','fa-download':'download','fa-code-branch':'variant','fa-chevron-right':'next','fa-chevron-left':'prev','fa-arrow-rotate-left':'review','fa-arrow-right':'next','fa-volume-xmark':'mute','fa-volume-low':'speaker_low','fa-user':'user','fa-table-list':'list','fa-table-columns':'table','fa-table':'table','fa-sun':'sun','fa-moon':'moon','fa-stop':'stop','fa-spell-check':'scramble','fa-shuffle':'shuffle','fa-rotate-left':'repeat','fa-puzzle-piece':'cloze','fa-medal':'health','fa-magnifying-glass':'search','fa-lock':'lock','fa-language':'globe','fa-key':'key','fa-headphones':'headphone','fa-folder-open':'import','fa-folder':'folder','fa-file-arrow-up':'upload','fa-eye':'eyes','fa-eraser':'broom','fa-dumbbell':'brain','fa-clone':'flashcards','fa-circle-xmark':'wrong','fa-circle-info':'info','fa-check':'check','fa-chart-simple':'stats','fa-book':'dict','fa-arrow-left':'prev','fa-cloud':'cloud','fa-right-from-bracket':'door','fa-envelope':'mail','fa-play':'play','fa-star':'star','fa-thumbtack':'pin'};
function iconify(root){
 if(!root||!root.querySelectorAll)return;
 root.querySelectorAll('i.fa-solid').forEach(i=>{const cls=[...i.classList];const fa=cls.find(c=>c.startsWith('fa-')&&c!=='fa-solid');const k=FA_MAP[fa];if(!k||!ICONS[k])return;
  const t=document.createElement('template');t.innerHTML=icoSvg(k,'');const sv=t.content.firstChild;sv.setAttribute('class','ico fi shrink-0 select-none '+cls.filter(c=>!c.startsWith('fa-')&&!/^(text-(xs|sm|base|lg|xl|2xl|3xl|\[)|opacity-)/.test(c)).join(' '));i.replaceWith(sv);});
}
function startIconObserver(){iconify(document.body);new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches('i.fa-solid'))iconify(n.parentNode);else iconify(n);}));}).observe(document.body,{childList:true,subtree:true});}

/* ---------- Gộp dữ liệu giữa các thiết bị (imported from core-utils.js) ---------- */

const LEGACY_LOAD=app.load,BASE_GO=app.go,BASE_SETTINGS=app.openSettings,BASE_LIBRARY=app.renderLibrary;
Object.assign(app,{
 user:null,fb:null,unsub:null,syncState:'local',lastSync:0,pushing:false,pushAgain:false,pendingSnap:null,authMode:'login',
 get deviceId(){let d=null;try{d=localStorage.getItem(DEVICE_STORE);if(!d){d=uid('dev');localStorage.setItem(DEVICE_STORE,d);}}catch(e){d=d||'dev-x';}return d;},

 /* ---------- Lưu trữ gọn ---------- */
 packP(c){return packProgress(c);},
 unpackP(c,a){return unpackProgress(c,a);},
 snapshot(){
  const d=this.data;const progress={},presetMeta={};
  d.sets.forEach(s=>{if(!s.preset)return;const m={};if(s.bestMatchTime)m.bm=s.bestMatchTime;if(s.edited){m.cards=s.cards;m.t=s.updatedAt||0;}if(Object.keys(m).length)presetMeta[s.id]=m;s.cards.forEach(c=>{if(c.srs.seen||c.pron.tries||c.srs.last)progress[c.id]=this.packP(c);});});
  const dailyDev={...(d.dailyDev||{})};dailyDev[this.deviceId]=d.daily||{};
  return{v:5,updatedAt:d.updatedAt||0,owner:d.owner||null,mine:d.sets.filter(s=>!s.preset),progress,presetMeta,dailyDev,prefs:d.prefs,deleted:d.deleted||{},presetResetAt:d.presetResetAt||0};
 },
 restore(snap){
  snap=snap||{};const sets=buildPresetSets();const meta=snap.presetMeta||{},prog=snap.progress||{},ra=snap.presetResetAt||0;
  sets.forEach(s=>{const m=meta[s.id];if(m){if(m.bm)s.bestMatchTime=m.bm;if(m.cards){s.cards=m.cards.map(normalizeCard);s.edited=true;s.updatedAt=m.t||0;}}s.cards.forEach(c=>{const p=prog[c.id];if(p&&(p[5]||0)>=ra)this.unpackP(c,p);});});
  const mine=(snap.mine||[]).map(s=>({...s,preset:false,cards:(s.cards||[]).map(normalizeCard)}));
  const dd=snap.dailyDev||{};
  const prefs=Object.assign({accent:'uk',sound:true,aiModel:CLAUDE_DEFAULT,aiHistory:[]},snap.prefs||{});
  prefs.aiModel=migrateAiModel(prefs.aiModel);
  return{version:5,sets:[...mine,...sets],daily:dd[this.deviceId]||{},dailyDev:dd,prefs,deleted:snap.deleted||{},presetResetAt:ra,updatedAt:snap.updatedAt||0,owner:snap.owner||null};
 },
 dayStat(k){const out={r:0,ok:0,bad:0,nw:0,pron:0,pronSum:0};const add=o=>{if(!o)return;Object.keys(out).forEach(f=>out[f]+=o[f]||0);};add((this.data.daily||{})[k]);Object.entries(this.data.dailyDev||{}).forEach(([dev,D])=>{if(dev!==this.deviceId)add(D[k]);});return out;},
 load(){
  let snap=null;try{snap=JSON.parse(localStorage.getItem(STORE5)||'null');}catch(e){}
  if(snap&&snap.v===5){this.data=this.restore(snap);this.persist(false);return;}
  LEGACY_LOAD.call(this);this.data.dailyDev={};this.data.deleted={};this.data.updatedAt=Date.now();this.persist(false);
 },
 persist(changed=true){
  if(!this.data)return;
  clearTimeout(this._saveT);this._saveT=null;
  const shouldSync=changed!==false||this._dirty;
  if(shouldSync)this.data.updatedAt=Date.now();
  this._dirty=false;
  try{localStorage.setItem(STORE5,JSON.stringify(this.snapshot()));}catch(e){if(!this._quotaWarned){this._quotaWarned=true;this.toast('Bộ nhớ trình duyệt đầy — hãy đăng nhập để lưu lên tài khoản','error');}}
  if(shouldSync)this.queueSync();
 },
 pruneOldHistory(){
  const before=checkFirestoreBudget(this.snapshot());
  const {removed}=pruneSnapshotHistory(this.data.prefs);
  if(!removed){this.toast('Lịch sử AI & Reading đã gọn, chưa cần dọn thêm');return;}
  this.persist(true);
  const after=checkFirestoreBudget(this.snapshot());
  this.toast(`Đã dọn ${removed} mục cũ (${before.kb} KB → ${after.kb} KB)`,'success');
  if($('modal-root')&&$('modal-root').innerHTML&&$('acct-storage-box'))this.openAccount();
  if(this.user)this.pushNow();
 },
 freshSnap(){return{v:5,updatedAt:Date.now(),owner:null,mine:[],progress:{},presetMeta:{},dailyDev:{},prefs:{},deleted:{},presetResetAt:0};},

 /* ---------- Điều hướng: áp dụng dữ liệu đồng bộ khi rời màn học ---------- */
 go(view){
  if(this.pendingSnap&&view!=='study'&&!$('modal-root').innerHTML){const s=this.pendingSnap;this.pendingSnap=null;this.data=this.restore(mergeSnaps(this.snapshot(),s));this.persist(false);}
  if(view==='study'&&this.currentSetId&&this.currentSetId!=='__review__'){this.data.prefs.lastSet=this.currentSetId;}
  BASE_GO.call(this,view);
 },

 /* ---------- Firebase ---------- */
 fbConfig(){if(FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey)return FIREBASE_CONFIG;try{const c=JSON.parse(localStorage.getItem(FB_CFG_STORE)||'null');if(c&&c.apiKey&&c.projectId)return c;}catch(e){}return null;},
 parseFbConfig(t){t=String(t||'').trim();if(!t)return null;try{const j=JSON.parse(t);if(j.apiKey)return j;}catch(e){}const o={};(t.match(/(\w+)\s*:\s*["'`]([^"'`]+)["'`]/g)||[]).forEach(p=>{const m=p.match(/(\w+)\s*:\s*["'`]([^"'`]+)["'`]/);o[m[1]]=m[2];});return o.apiKey&&o.projectId&&o.authDomain&&o.appId?o:null;},
 fbImport(u){return window.__FB_MOCK__?window.__FB_MOCK__(u):import(u);},
 loadCompatSdk(){
  // Firebase SDK được nhúng sẵn trong file (không phụ thuộc CDN); dự phòng tải từ CDN nếu thiếu
  const run=id=>{const el=document.getElementById(id);if(!el||!el.textContent.trim()||el.textContent.includes('__FB_'))return false;const sc=document.createElement('script');sc.textContent=el.textContent;document.head.appendChild(sc);return true;};
  const cdn=(name)=>new Promise((res,rej)=>{const urls=[`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${name}-compat.js`,`https://cdn.jsdelivr.net/npm/firebase@${FB_VER}/firebase-${name}-compat.js`];const tryN=i=>{if(i>=urls.length)return rej(new Error('Không tải được Firebase ('+name+') từ CDN'));const sc=document.createElement('script');sc.src=urls[i];sc.onload=()=>res();sc.onerror=()=>{sc.remove();tryN(i+1);};document.head.appendChild(sc);};tryN(0);});
  return(async()=>{
   if(!(window.firebase&&window.firebase.apps)){if(!run('fbsdk-app'))await cdn('app');}
   if(!(window.firebase.auth)){if(!run('fbsdk-auth'))await cdn('auth');}
   if(!(window.firebase.firestore)){if(!run('fbsdk-firestore'))await cdn('firestore');}
   if(!window.firebase||!window.firebase.auth||!window.firebase.firestore)throw new Error('SDK Firebase không khởi động được');
  })();
 },
 async fbInit(){
  if(this.fb)return this.fb;const cfg=this.fbConfig();if(!cfg)return null;
  let appM,authM,fsM;
  if(window.__FB_MOCK__){const b=`https://www.gstatic.com/firebasejs/${FB_VER}/`;[appM,authM,fsM]=await Promise.all([this.fbImport(b+'firebase-app.js'),this.fbImport(b+'firebase-auth.js'),this.fbImport(b+'firebase-firestore.js')]);}
  else{
   await this.loadCompatSdk();const F=window.firebase;
   const wrap=s=>({exists:()=>s.exists,data:()=>s.data()});
   appM={initializeApp:c=>F.apps.length?F.app():F.initializeApp(c)};
   authM={getAuth:()=>F.auth(),onAuthStateChanged:(a,cb)=>a.onAuthStateChanged(cb),getRedirectResult:a=>a.getRedirectResult(),GoogleAuthProvider:F.auth.GoogleAuthProvider,
    signInWithPopup:(a,p)=>a.signInWithPopup(p),signInWithRedirect:(a,p)=>a.signInWithRedirect(p),createUserWithEmailAndPassword:(a,e,p)=>a.createUserWithEmailAndPassword(e,p),
    signInWithEmailAndPassword:(a,e,p)=>a.signInWithEmailAndPassword(e,p),signOut:a=>a.signOut(),sendPasswordResetEmail:(a,e)=>a.sendPasswordResetEmail(e)};
   fsM={getFirestore:()=>F.firestore(),doc:(db,c,id)=>db.collection(c).doc(id),getDoc:r=>r.get().then(wrap),setDoc:(r,d)=>r.set(d),onSnapshot:(r,fn,err)=>r.onSnapshot(s=>fn(wrap(s)),err)};
  }
  const fapp=appM.initializeApp(cfg);const auth=authM.getAuth(fapp);const db=fsM.getFirestore(fapp);
  this.fb={appM,authM,fsM,auth,db};
  authM.onAuthStateChanged(auth,u=>this.onAuth(u));
  Promise.resolve(authM.getRedirectResult(auth)).catch(e=>this.authError(e));
  return this.fb;
 },
 skipLogin(){try{return localStorage.getItem(SKIP_LOGIN)==='1';}catch(e){return false;}},
 async authBoot(){
  const cfg=this.fbConfig();
  if(!cfg){this.setSync('local');if(!this.skipLogin())this.showLogin();return;}
  this.authChecking=true;if(!this.skipLogin())this.showLogin();
  try{await this.fbInit();}catch(e){this.authChecking=false;this.fbErr='Không khởi động được dịch vụ đăng nhập ('+((e&&e.message)||e)+'). Thử: tắt trình chặn quảng cáo cho trang này, kiểm tra mạng, rồi tải lại trang.';console.error(e);this.setSync('error');if($('auth-root').innerHTML)this.showLogin();}
 },
 async onAuth(u){
  this.authChecking=false;
  if(!u){this.user=null;if(this.unsub){this.unsub();this.unsub=null;}this.setSync('local');if(!this.skipLogin()||$('auth-root').innerHTML)this.showLogin();return;}
  this.user=u;this.hideLogin();this.setSync('syncing');
  const {fsM,db}=this.fb;const ref=fsM.doc(db,'users',u.uid);
  try{
   const rd=await fsM.getDoc(ref);const remote=rd.exists()?JSON.parse(rd.data().blob||'null'):null;
   const local=this.snapshot();const sameOwner=!this.data.owner||this.data.owner===u.uid;
   let snap=sameOwner?mergeSnaps(local,remote):(remote||this.freshSnap());
   snap.owner=u.uid;this.data=this.restore(snap);this.persist(false);
   this.lastRemote=remote?remote.updatedAt:0;
   await this.pushNow(true);
   if(this.unsub)this.unsub();
   this.unsub=fsM.onSnapshot(ref,d=>this.onRemote(d),()=>this.setSync('error'));
   this.go(this.view==='study'?'library':this.view);
   this.toast(`Đã đăng nhập: ${u.email||u.displayName||'tài khoản'} — tiến độ tự đồng bộ`,'success');
  }catch(e){this.setSync('error');this.toast('Đăng nhập được nhưng chưa đồng bộ được: '+this.fsErr(e),'error');}
 },
 onRemote(d){
  if(!d.exists())return;const x=d.data();if(x.by===this.deviceId||!x.blob)return;if(x.updatedAt&&x.updatedAt<=(this.lastRemote||0))return;
  let r;try{r=JSON.parse(x.blob);}catch(e){return;}this.lastRemote=x.updatedAt||r.updatedAt||0;
  const merged=mergeSnaps(this.snapshot(),r);merged.owner=this.user.uid;
  if(this.view==='study'||$('modal-root').innerHTML){this.pendingSnap=merged;}
  else{this.data=this.restore(merged);this.persist(false);if(['library','stats','plan'].includes(this.view))BASE_GO.call(this,this.view);}
  this.lastSync=Date.now();this.setSync('ok');this.toast('Đã cập nhật tiến độ từ thiết bị khác','info');
 },
 queueSync(){if(!this.user||!this.fb)return;this.setSync('syncing');clearTimeout(this._syncT);this._syncT=setTimeout(()=>this.pushNow(),2500);},
 async pushNow(skipMerge){
  if(!this.user||!this.fb)return;if(this.pushing){this.pushAgain=true;return;}this.pushing=true;clearTimeout(this._syncT);
  const {fsM,db}=this.fb;const ref=fsM.doc(db,'users',this.user.uid);
  try{
   let snap=this.snapshot();
   if(!skipMerge){const rd=await fsM.getDoc(ref);if(rd.exists()){const x=rd.data();if(x.by!==this.deviceId&&x.blob){const r=JSON.parse(x.blob);snap=mergeSnaps(snap,r);this.lastRemote=x.updatedAt||0;if(this.view==='study'||$('modal-root').innerHTML)this.pendingSnap=snap;else{this.data=this.restore(snap);this.persist(false);}}}}
   snap.owner=this.user.uid;snap.updatedAt=Math.max(snap.updatedAt||0,Date.now());const blob=JSON.stringify(snap);
   const budget=checkFirestoreBudget(blob);
   if(budget.overLimit){this.setSync('error');this.syncErr=`Dữ liệu ${budget.kb} KB vượt mức 950 KB — mở Tài khoản → Dọn lịch sử cũ.`;this.toast(`Dữ liệu đồng bộ quá lớn (${budget.kb} KB / 950 KB) — vào Tài khoản để dọn lịch sử AI & Reading cũ`,'error');return;}
   if(budget.warn&&!this._sizeWarned){this._sizeWarned=true;this.toast(`Dữ liệu đồng bộ đã dùng ${budget.kb}/950 KB (${budget.pct}%) — nên dọn bớt lịch sử AI/Reading cũ trong mục Tài khoản`);}
   await fsM.setDoc(ref,{blob,updatedAt:snap.updatedAt,by:this.deviceId,email:this.user.email||'',v:5});
   this.lastSync=Date.now();this.setSync('ok');
  }catch(e){this.setSync('error');this.syncErr=this.fsErr(e);}
  finally{this.pushing=false;if(this.pushAgain){this.pushAgain=false;this.queueSync();}}
 },
 fsErr(e){const c=(e&&e.code)||'';return c==='permission-denied'?'Firestore chặn truy cập — kiểm tra lại Rules (xem Cài đặt → Đồng bộ).':c==='unavailable'?'Mất kết nối mạng — sẽ tự đồng bộ khi có mạng.':(e&&e.message)||'Lỗi không rõ';},
 setSync(st){
  this.syncState=st;const b=$('acct-dot');if(!b)return;
  const map={ok:['bg-emerald-500','Đã đồng bộ'],syncing:['bg-amber-400 animate-pulse','Đang đồng bộ…'],error:['bg-rose-500','Lỗi đồng bộ'],local:['bg-slate-400','Chỉ lưu trên máy này']};
  b.className='absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-ink-bg '+map[st][0];$('acct-btn').title=map[st][1];
 },

 /* ---------- Màn hình đăng nhập ---------- */
 showLogin(){
  const cfg=this.fbConfig();const m=this.authMode;
  const benefit=(k,t,s)=>`<div class="flex gap-3 items-start">${ico(k,'w-8 h-8')}<div><p class="font-semibold text-sm">${t}</p><p class="text-xs text-slate-500">${s}</p></div></div>`;
  $('auth-root').innerHTML=`<div class="fixed inset-0 z-[80] bg-slate-50 dark:bg-ink-bg overflow-y-auto" role="dialog" aria-modal="true" aria-label="${m==='signup'?'Tạo tài khoản':m==='reset'?'Lấy lại mật khẩu':'Đăng nhập'}"><div class="min-h-full flex items-center justify-center p-4"><div class="w-full max-w-md space-y-5 py-6">
   <div class="text-center space-y-2"><span class="brand-mark" style="width:44px;height:44px;font-size:22px;border-radius:8px" aria-hidden="true">L</span><h1 class="text-2xl font-extrabold tracking-tight">Linh &amp; Lâm</h1><p class="text-sm text-slate-500">Sổ từ vựng IELTS theo buổi · 1.950 từ A1 → C2</p></div>
   <div class="card p-5 sm:p-6 space-y-5 shadow-xl">
    <div><h2 class="font-bold text-lg">${m==='signup'?'Tạo tài khoản':m==='reset'?'Lấy lại mật khẩu':'Đăng nhập'}</h2><p class="text-sm text-slate-500">Học trên điện thoại, tiếp tục trên máy tính — tiến độ tự lưu.</p></div>
    <div class="space-y-3">${benefit('cloud','Tự đồng bộ','Thẻ đã thuộc, lịch ôn, điểm phát âm, học phần riêng')}${benefit('lock','Riêng tư','Chỉ tài khoản của bạn đọc được dữ liệu của bạn')}${benefit('review','Không cần sao lưu thủ công','Đăng nhập cùng tài khoản là xong')}</div>
    ${this.authChecking?`<div class="text-center text-sm text-brand-600 py-3"><i class="fa-solid fa-spinner fa-spin mr-1"></i>Đang kiểm tra đăng nhập…</div>`:cfg&&!this.fbErr?`
     ${m==='reset'?'':`<button onclick="app.loginGoogle()" class="w-full btn border border-slate-300 dark:border-ink-line bg-white dark:bg-ink-card hover:bg-slate-50 dark:hover:bg-white/5 py-3">${ico('globe','w-5 h-5')}Tiếp tục với Google</button>
     <div class="flex items-center gap-3 text-xs text-slate-400"><span class="flex-1 h-px bg-slate-200 dark:bg-ink-line"></span>hoặc dùng email<span class="flex-1 h-px bg-slate-200 dark:bg-ink-line"></span></div>`}
     <form onsubmit="event.preventDefault();app.loginEmail()" class="space-y-3">
      <div class="relative">${ico('mail','w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2')}<input id="lg-email" aria-label="Email" type="email" autocomplete="email" required class="input pl-10 py-2.5" placeholder="Email"></div>
      ${m==='reset'?'':`<div class="relative">${ico('key','w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2')}<input id="lg-pass" aria-label="Mật khẩu" type="password" autocomplete="${m==='signup'?'new-password':'current-password'}" required minlength="6" class="input pl-10 py-2.5" placeholder="Mật khẩu (ít nhất 6 ký tự)"></div>`}
      <button id="lg-submit" class="w-full btn-primary py-3">${m==='signup'?'Tạo tài khoản':m==='reset'?'Gửi email đặt lại mật khẩu':'Đăng nhập'}</button>
     </form>
     <p id="lg-err" class="text-sm text-rose-600"></p>
     <div class="flex justify-between text-sm">${m==='login'?`<button class="text-brand-600 hover:underline" onclick="app.authMode='signup';app.showLogin()">Tạo tài khoản mới</button><button class="text-slate-500 hover:underline" onclick="app.authMode='reset';app.showLogin()">Quên mật khẩu?</button>`:`<button class="text-brand-600 hover:underline" onclick="app.authMode='login';app.showLogin()">← Quay lại đăng nhập</button>`}</div>`
    :`<div class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200 space-y-2">${this.fbErr?`<p>${esc(this.fbErr)}</p>`:`<p class="font-semibold">Máy chủ đồng bộ chưa được bật.</p><p>Người quản lý app chỉ cần thiết lập <b>1 lần (~10 phút, miễn phí)</b>; sau đó mọi thiết bị chỉ việc đăng nhập.</p><button class="btn-primary text-xs py-1.5" onclick="app.hideLogin();app.openSettings('sync')">Xem hướng dẫn thiết lập</button>`}</div>`}
   </div>
   <div class="text-center space-y-2"><button onclick="app.continueOffline()" class="btn-soft">Dùng ngay, không cần tài khoản</button><label class="flex items-center justify-center gap-2 text-xs text-slate-500"><input id="lg-skip" type="checkbox" class="accent-indigo-600" ${this.skipLogin()?'checked':''}>Không hiện màn hình này nữa trên máy này</label><p class="text-[11px] text-slate-400">Chế độ không tài khoản chỉ lưu tiến độ trên trình duyệt này. Bạn có thể đăng nhập sau ở biểu tượng ${ico('user','w-4 h-4')} góc trên.</p></div>
  </div></div></div>`;
 },
 hideLogin(){$('auth-root').innerHTML='';},
 continueOffline(){try{localStorage.setItem(SKIP_LOGIN,$('lg-skip')&&$('lg-skip').checked?'1':'0');}catch(e){}this.hideLogin();},
 lgErr(t){const e=$('lg-err');if(e)e.textContent=t;else this.toast(t,'error');},
 authError(e){
  if(!e||!e.code)return;const map={'auth/invalid-credential':'Email hoặc mật khẩu không đúng.','auth/wrong-password':'Mật khẩu không đúng.','auth/user-not-found':'Chưa có tài khoản với email này — bấm "Tạo tài khoản mới".','auth/email-already-in-use':'Email này đã có tài khoản — hãy đăng nhập.','auth/weak-password':'Mật khẩu cần ít nhất 6 ký tự.','auth/invalid-email':'Email không hợp lệ.','auth/network-request-failed':'Mất kết nối mạng.','auth/too-many-requests':'Thử quá nhiều lần — đợi một lát rồi thử lại.','auth/unauthorized-domain':'Tên miền này chưa được cho phép. Vào Firebase → Authentication → Settings → Authorized domains và thêm tên miền đang mở app.','auth/operation-not-allowed':'Phương thức đăng nhập này chưa được bật trong Firebase → Authentication → Sign-in method.','auth/popup-closed-by-user':'Bạn đã đóng cửa sổ đăng nhập.','auth/operation-not-supported-in-this-environment':'Đăng nhập Google cần mở app qua https:// (VD: GitHub Pages), không mở trực tiếp file.'};
  this.lgErr(map[e.code]||('Lỗi đăng nhập: '+e.code));
 },
 async loginGoogle(){
  try{await this.fbInit();const {authM,auth}=this.fb;const prov=new authM.GoogleAuthProvider();prov.setCustomParameters({prompt:'select_account'});
   try{await authM.signInWithPopup(auth,prov);}catch(e){
    const canRedirect=location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
    if(['auth/popup-blocked','auth/cancelled-popup-request'].includes(e.code)||(canRedirect&&e.code==='auth/operation-not-supported-in-this-environment'))return authM.signInWithRedirect(auth,prov);
    throw e;
   }}
  catch(e){this.authError(e);}
 },
 async loginEmail(){
  const email=($('lg-email')||{}).value||'',pass=($('lg-pass')||{}).value||'';const btn=$('lg-submit');if(btn){btn.disabled=true;}
  try{await this.fbInit();const {authM,auth}=this.fb;
   if(this.authMode==='reset'){await authM.sendPasswordResetEmail(auth,email.trim());this.lgErr('');this.toast('Đã gửi email đặt lại mật khẩu — kiểm tra hộp thư (cả mục Spam)','success');this.authMode='login';this.showLogin();return;}
   if(this.authMode==='signup')await authM.createUserWithEmailAndPassword(auth,email.trim(),pass);else await authM.signInWithEmailAndPassword(auth,email.trim(),pass);}
  catch(e){this.authError(e);}finally{if(btn)btn.disabled=false;}
 },
 async logout(){
  this.confirm('Đăng xuất?','Tiến độ đã lưu trên tài khoản. Dữ liệu trên máy này sẽ được xóa để người khác dùng máy không thấy được — đăng nhập lại là có đủ.',async()=>{
   try{await this.pushNow();}catch(e){}
   try{if(this.unsub){this.unsub();this.unsub=null;}await this.fb.authM.signOut(this.fb.auth);}catch(e){}
   this.user=null;this.data=this.restore(this.freshSnap());this.persist(false);this.closeModal();this.go('library');try{localStorage.setItem(SKIP_LOGIN,'0');}catch(e){}this.showLogin();});
 },
 openAccount(){
  const u=this.user;const cfg=this.fbConfig();
  const st={ok:'Đã đồng bộ',syncing:'Đang đồng bộ…',error:'Lỗi đồng bộ',local:'Chỉ lưu trên máy này'}[this.syncState];
  const budget=checkFirestoreBudget(this.snapshot());
  const photo=u&&u.photoURL?safeHttpUrl(u.photoURL):'';
  $('modal-root').innerHTML=`<div class="modal-wrap" role="dialog" aria-modal="true" aria-label="Tài khoản"><div class="modal-box sm:max-w-md">
   <div class="modal-head"><h2 class="font-bold text-lg flex items-center gap-2">${ico('user','w-7 h-7')}Tài khoản</h2><button type="button" class="btn-icon" aria-label="Đóng hộp thoại" onclick="app.closeModal()"><i class="fa-solid fa-xmark"></i></button></div>
   <div class="modal-body space-y-4">
    ${u?`<div class="flex items-center gap-3">${photo?`<img src="${esc(photo)}" class="w-12 h-12 rounded-full" referrerpolicy="no-referrer" alt="">`:ico('user','w-12 h-12')}<div class="min-w-0"><p class="font-semibold truncate">${esc(u.displayName||u.email||'Tài khoản')}</p><p class="text-sm text-slate-500 truncate">${esc(u.email||'')}</p></div></div>
     <div class="rounded-xl bg-slate-50 dark:bg-white/5 p-3 text-sm flex items-center gap-2">${ico(this.syncState==='ok'?'ok':this.syncState==='error'?'warn':'cloud','w-6 h-6')}<div><b>${st}</b>${this.lastSync?`<p class="text-xs text-slate-500">Lần cuối: ${new Date(this.lastSync).toLocaleTimeString('vi-VN')}</p>`:''}${this.syncState==='error'&&this.syncErr?`<p class="text-xs text-rose-600">${esc(this.syncErr)}</p>`:''}</div></div>
     <div id="acct-storage-box" class="rounded-xl border ${budget.overLimit?'border-rose-400 bg-rose-500/10':budget.warn?'border-amber-300 bg-amber-50 dark:bg-amber-500/10':'border-slate-200 dark:border-ink-line bg-slate-50 dark:bg-white/5'} p-3 space-y-2 text-xs">
      <div class="flex justify-between font-semibold"><span>Dung lượng dữ liệu đồng bộ</span><span>${budget.kb} / 950 KB (${budget.pct}%)</span></div>
      <div class="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden"><div class="h-full rounded-full ${budget.overLimit?'bg-rose-500':budget.warn?'bg-amber-500':'bg-brand-500'}" style="width:${budget.pct}%"></div></div>
      ${budget.warn?`<p class="text-amber-800 dark:text-amber-200">Dữ liệu gần chạm trần 950 KB của Firestore — hãy dọn bớt lịch sử chat AI & bài Reading cũ (không ảnh hưởng từ vựng đã học).</p>`:''}
      <button type="button" class="btn-soft text-xs py-1" data-act="prune-history"><i class="fa-solid fa-eraser"></i>Dọn lịch sử AI & Reading cũ</button>
     </div>
     <p class="text-sm text-slate-500">Mở app trên thiết bị khác và đăng nhập cùng tài khoản này — tiến độ sẽ tự xuất hiện. Mọi thay đổi được lưu sau khoảng 3 giây.</p>
     <div class="flex flex-wrap gap-2"><button type="button" class="btn-primary" onclick="app.pushNow().then(()=>app.openAccount())"><i class="fa-solid fa-rotate"></i>Đồng bộ ngay</button><button type="button" class="btn-soft" onclick="app.logout()"><i class="fa-solid fa-right-from-bracket"></i>Đăng xuất</button></div>`
    :`<div class="rounded-xl bg-slate-50 dark:bg-white/5 p-4 text-sm space-y-2"><p class="font-semibold">${ico('lock','w-5 h-5')} Bạn đang dùng chế độ không tài khoản</p><p class="text-slate-500">Tiến độ chỉ lưu trên trình duyệt này. Đăng nhập để tự đồng bộ giữa điện thoại và máy tính — tiến độ hiện tại sẽ được gộp vào tài khoản.</p></div>
     <div id="acct-storage-box" class="rounded-xl border border-slate-200 dark:border-ink-line bg-slate-50 dark:bg-white/5 p-3 flex items-center justify-between gap-2 text-xs"><span>Dung lượng hiện tại: <b>${budget.kb} KB</b></span><button type="button" class="btn-soft text-xs py-1" data-act="prune-history">Dọn lịch sử cũ</button></div>
     <button type="button" class="btn-primary w-full py-3" onclick="app.closeModal();app.authMode='login';app.showLogin()">${ico('cloud','w-5 h-5')}Đăng nhập / Tạo tài khoản</button>
     ${cfg?'':`<button type="button" class="btn-soft w-full" onclick="app.openSettings('sync')">Hướng dẫn bật đồng bộ (người quản lý app)</button>`}`}
   </div></div></div>`;
 },
 injectAccountButton(){
  const set=document.querySelector('header button[onclick="app.openSettings()"]');if(!set||$('acct-btn'))return;
  const b=document.createElement('button');b.type='button';b.id='acct-btn';b.className='btn-icon relative';b.title='Tài khoản';b.setAttribute('aria-label','Tài khoản và đồng bộ');b.onclick=()=>this.openAccount();b.innerHTML=`${ico('user','w-5 h-5')}<span id="acct-dot"></span>`;set.parentNode.insertBefore(b,set);this.setSync(this.syncState);
 },

 /* ---------- Cài đặt: thêm mục đồng bộ ---------- */
 openSettings(section){
  BASE_SETTINGS.call(this);
  const cfg=this.fbConfig();const link=(!FIREBASE_CONFIG&&cfg)?location.origin+location.pathname+'#fbcfg='+btoa(unescape(encodeURIComponent(JSON.stringify(cfg)))):'';
  const budget=checkFirestoreBudget(this.snapshot());
  const steps=['Vào <a class="text-brand-600 underline" target="_blank" rel="noopener noreferrer" href="https://console.firebase.google.com/">console.firebase.google.com</a> → <b>Add project</b> (có thể tắt Google Analytics).','<b>Build → Authentication → Get started</b> → bật <b>Email/Password</b> và <b>Google</b>.','<b>Build → Firestore Database → Create database</b> → chọn vùng <i>asia-southeast1</i> → chế độ <i>production</i>.','Trong Firestore → tab <b>Rules</b> → dán đoạn luật bên dưới → <b>Publish</b> (để mỗi người chỉ đọc được dữ liệu của mình).','<b>Project settings → Your apps → biểu tượng &lt;/&gt; (Web)</b> → đăng ký app → sao chép đoạn <code>firebaseConfig</code>.','Dán đoạn đó vào ô bên dưới → <b>Lưu cấu hình</b>.','<b>Authentication → Settings → Authorized domains</b> → thêm tên miền nơi bạn mở app (VD: <code>tên-github.github.io</code>).','Cho mọi thiết bị: cấu hình <code>FIREBASE_CONFIG</code> trực tiếp trong mã nguồn trước khi đưa lên GitHub Pages.'];
  const sec=document.createElement('div');sec.id='set-sync';sec.className='space-y-3 border-t border-slate-200 dark:border-ink-line pt-4';
  sec.innerHTML=`<div class="flex items-center gap-2">${ico('cloud','w-7 h-7')}<h3 class="font-semibold">Đồng bộ tài khoản ${cfg?'<span class="chip bg-emerald-500/15 text-emerald-600">Đã bật</span>':'<span class="chip bg-slate-500/15 text-slate-500">Chưa bật</span>'}</h3></div>
   <p class="text-sm text-slate-500">App dùng Firebase (miễn phí, của Google) để lưu tiến độ theo tài khoản. Dung lượng hiện tại: <b>${budget.kb} / 950 KB</b>.</p>
   ${budget.warn?`<div class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2"><span>Sắp chạm giới hạn 950 KB của Firestore.</span><button type="button" class="btn-soft text-xs py-1 shrink-0" data-act="prune-history">Dọn lịch sử cũ</button></div>`:''}
   <details ${section==='sync'&&!cfg?'open':''} class="rounded-xl bg-slate-50 dark:bg-white/5 p-3"><summary class="cursor-pointer text-sm font-semibold">Hướng dẫn thiết lập (~10 phút)</summary><ol class="list-decimal pl-5 mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">${steps.map(s=>`<li>${s}</li>`).join('')}</ol>
    <div class="mt-2 relative"><pre class="text-[11px] bg-slate-900 text-slate-100 rounded-lg p-3 overflow-x-auto">${esc(FB_RULES)}</pre><button type="button" class="absolute top-2 right-2 btn-soft text-[11px] py-1 px-2" data-act="copy-fb-rules">Sao chép</button></div></details>
   <label class="label">Cấu hình Firebase (firebaseConfig)</label><textarea id="fb-cfg" rows="4" class="input font-mono text-xs" placeholder='const firebaseConfig = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };'>${cfg?esc(JSON.stringify(cfg,null,1)):''}</textarea>
   <div class="flex flex-wrap gap-2"><button type="button" class="btn-primary" onclick="app.saveFbConfig()">${ico('save','w-5 h-5')}Lưu cấu hình</button>${link?`<button type="button" class="btn-soft" data-act="copy-text" data-text="${esc(link)}" data-msg="Đã sao chép link — mở link này trên thiết bị khác và xác nhận">${ico('pin','w-5 h-5')}Sao chép link kích hoạt</button>`:''}${cfg&&!FIREBASE_CONFIG?`<button type="button" class="btn-soft text-rose-600" data-act="clear-fb-cfg">Gỡ cấu hình</button>`:''}</div><p id="fb-msg" class="text-sm"></p>`;
  const body=document.querySelector('#modal-root .modal-body');if(body){body.appendChild(sec);if(section==='sync')setTimeout(()=>sec.scrollIntoView({behavior:'smooth'}),60);}
 },
 clearFbConfig(){try{localStorage.removeItem(FB_CFG_STORE);}catch(e){}location.reload();},
 clearGemKey(){try{localStorage.removeItem(GEM_KEY_STORE);}catch(e){}this.openSettings('ai');this.toast('Đã xóa Gemini API key');},
 saveFbConfig(){const parsed=this.parseFbConfig($('fb-cfg').value);const c=validateFbConfig(parsed);if(!c){$('fb-msg').innerHTML='<span class="text-rose-600">Không đọc được cấu hình hợp lệ — cần có apiKey, authDomain, projectId, appId.</span>';return;}try{localStorage.setItem(FB_CFG_STORE,JSON.stringify(c));}catch(e){}$('fb-msg').innerHTML='<span class="text-emerald-600">Đã lưu — đang tải lại để bật đăng nhập…</span>';setTimeout(()=>location.reload(),700);},
 copyText(t,msg){const done=()=>this.toast(msg||'Đã sao chép','success');if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,()=>{prompt('Sao chép:',t);});else prompt('Sao chép:',t);},
 readHashConfig(){
  const m=(location.hash||'').match(/fbcfg=([^&]+)/);if(!m)return;
  try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  if(FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey)return;
  try{
   const parsed=JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1])))));
   const c=validateFbConfig(parsed);
   if(c)this._pendingFbCfg=c;
  }catch(e){}
 },

 loadLib(kind){
  const url={pdf:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',docx:'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js'}[kind];
  if((kind==='pdf'&&window.pdfjsLib)||(kind==='docx'&&window.mammoth))return Promise.resolve();
  return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=url;sc.onload=()=>res();sc.onerror=()=>rej(new Error('Không tải được thư viện đọc file — kiểm tra mạng'));document.head.appendChild(sc);});
 },
 exportBackup(){this.persist(false);const blob=new Blob([JSON.stringify(this.snapshot())],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`linhlam-sao-luu-${dayKey()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);this.toast(this.user?'Đã tải bản sao lưu (tiến độ vẫn tự đồng bộ theo tài khoản)':'Đã tải file sao lưu','success');},
 importBackup(e){const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;f.text().then(t=>{let obj;try{obj=JSON.parse(t);}catch(x){return this.toast('File không hợp lệ','error');}
  const ok=obj&&(obj.v===5||Array.isArray(obj.sets));if(!ok)return this.toast('File không phải bản sao lưu Linh&Lâm','error');
  this.confirm('Khôi phục từ bản sao lưu?','Tiến độ trong file sẽ được gộp với tiến độ hiện tại (giữ kết quả mới nhất của từng từ).',()=>{
   let snap;if(obj.v===5)snap=obj;else{const keep=localStorage.getItem(STORE_KEY);localStorage.setItem(STORE_KEY,JSON.stringify(obj));const cur=this.data;LEGACY_LOAD.call(this);snap=this.snapshot();this.data=cur;if(keep)localStorage.setItem(STORE_KEY,keep);else localStorage.removeItem(STORE_KEY);}
   const m=mergeSnaps(this.snapshot(),snap);m.owner=this.data.owner;this.data=this.restore(m);this.persist();this.go('library');this.toast('Đã khôi phục và gộp dữ liệu','success');});});},
 /* ---------- Bảng từ: thêm thao tác cho từng từ ---------- */
 renderList(){
  const s=this.getCurrentSet();
  $('mode-body').innerHTML=`<div class="space-y-3">
   <div class="card p-3 flex flex-wrap items-center justify-between gap-2 text-sm"><span class="text-slate-500">${s.cards.length} từ · ${s.cards.filter(c=>cardState(c)==='mastered').length} thành thạo</span><div class="flex flex-wrap gap-1.5">${s.cards.length?`<button type="button" class="btn-soft text-xs py-1.5" title="Tải bảng 2 cột Anh | Việt để xem lại, in ra" data-act="export-set" data-kind="docx" data-id="${esc(s.id)}"><i class="fa-solid fa-download"></i>Word</button><button type="button" class="btn-soft text-xs py-1.5" data-act="export-set" data-kind="pdf" data-id="${esc(s.id)}"><i class="fa-solid fa-download"></i>PDF</button>`:''}${s.virtual?'':`<button type="button" class="btn-soft text-xs py-1.5" data-act="open-editor" data-id="${esc(s.id)}"><i class="fa-solid fa-plus"></i>Thêm / sửa từ</button>`}</div></div>
   ${s.cards.map((c,i)=>`<div class="card p-4 grid md:grid-cols-12 gap-3" id="li-${esc(c.id)}">
   <div class="md:col-span-4 space-y-2"><div class="flex items-center gap-2 flex-wrap"><span class="text-xs text-slate-400">${i+1}.</span><h4 class="font-bold text-lg">${esc(c.term)}</h4>${c.pos?`<span class="chip ${posColor(c.pos)}">${esc(c.pos)}</span>`:''}${this.stateChip(c)}</div>${this.ipaRowHtml(c,false)}
    <div class="flex items-center gap-2 text-[11px] text-slate-500"><span>Độ chắc</span><div class="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-white/5"><div class="h-full rounded-full bg-brand-500" style="width:${strength(c)*100}%"></div></div>${c.pron.tries?`<span>${ico('speak','w-3.5 h-3.5')} ${c.pron.best}</span>`:''}</div>
    <div class="flex flex-wrap gap-1.5">
     <button type="button" class="btn-soft text-[11px] py-1 px-2" title="Đánh dấu đã thuộc" data-act="card-action" data-id="${esc(c.id)}" data-op="known">${ico('ok','w-4 h-4')}Đã thuộc</button>
     <button type="button" class="btn-soft text-[11px] py-1 px-2" title="Học lại từ đầu" data-act="card-action" data-id="${esc(c.id)}" data-op="reset">${ico('repeat','w-4 h-4')}Học lại</button>
     ${s.virtual?'':`<button type="button" class="btn-soft text-[11px] py-1 px-2 hover:!bg-rose-100 dark:hover:!bg-rose-500/20" title="Xóa khỏi học phần" data-act="card-action" data-id="${esc(c.id)}" data-op="delete">${ico('trash','w-4 h-4')}Xóa</button>`}
    </div></div>
   <div class="md:col-span-8 md:border-l md:pl-4 border-slate-100 dark:border-ink-line space-y-2.5 text-sm">${this.wordDetailHtml(c)}</div></div>`).join('')}</div>`;
 },
 cardAction(id,act){
  const s=this.getCurrentSet();const c=s&&s.cards.find(x=>x.id===id);if(!c)return;
  if(act==='known'){c.srs={box:5,due:Date.now()+30*DAY,seen:Math.max(1,c.srs.seen),right:c.srs.right+1,wrong:c.srs.wrong,last:Date.now()};this.toast(`“${c.term}” → Thành thạo`,'success');}
  else if(act==='reset'){c.srs={box:0,due:0,seen:0,right:0,wrong:0,last:Date.now()};this.toast(`“${c.term}” sẽ được học lại từ đầu`);}
  else if(act==='delete'){return this.confirm('Xóa từ này?',`Xóa “${c.term}” khỏi “${s.title}”?`,()=>{s.cards=s.cards.filter(x=>x.id!==id);s.updatedAt=Date.now();if(s.preset)s.edited=true;this.persist();this.renderList();this.toast('Đã xóa');});}
  this.persist();this.renderList();
 },

 /* ---------- Thư viện: thêm "Tiếp tục học" & trạng thái đồng bộ ---------- */
 renderLibrary(){
  BASE_LIBRARY.call(this);
  const last=this.data.prefs.lastSet&&this.sets.find(s=>s.id===this.data.prefs.lastSet);const plan=this.data.prefs.plan;
  if(last&&!plan){const host=document.querySelector('#view-library .card .flex.flex-wrap.gap-2');if(host){const b=document.createElement('button');b.className='btn-soft max-w-[16rem]';b.onclick=()=>this.openSet(last.id);b.innerHTML=`${ico(ICONS[last.icon]?last.icon:'mine','w-5 h-5')}<span class="truncate">Tiếp tục: ${esc(last.title)} ${last.level||''}</span>`;host.insertBefore(b,host.children[1]||null);}}
  if(!this.user&&this.fbConfig()){const top=$('view-library').firstElementChild;if(top){const n=document.createElement('button');n.className='w-full card p-3 flex items-center gap-3 text-left border-brand-300 dark:border-brand-500/40 hover:shadow-sm';n.onclick=()=>{this.authMode='login';this.showLogin();};n.innerHTML=`${ico('cloud','w-9 h-9')}<div class="flex-1"><p class="font-semibold text-sm">Đăng nhập để tự lưu tiến độ trên mọi thiết bị</p><p class="text-xs text-slate-500">Hiện tiến độ chỉ nằm trên trình duyệt này.</p></div>${ico('next','w-5 h-5')}`;top.insertBefore(n,top.firstChild);}}
 }
});

/* Khởi động: biểu tượng → cấu hình từ link (xác nhận an toàn) → app → nút tài khoản → đăng nhập */
const BASE_INIT=app.init;
app.init=function(){
 startIconObserver();this.readHashConfig();BASE_INIT.call(this);this.injectAccountButton();this.authBoot();
 if(this._pendingFbCfg){
  const cfg=this._pendingFbCfg;this._pendingFbCfg=null;
  this.confirm('Áp dụng cấu hình đồng bộ từ liên kết?',`Liên kết này yêu cầu kết nối đồng bộ với dự án Firebase “${cfg.projectId}” (${cfg.authDomain}). Chỉ đồng ý nếu bạn tin tưởng người gửi liên kết.`,()=>{
   try{localStorage.setItem(FB_CFG_STORE,JSON.stringify(cfg));}catch(e){}
   this.toast('Đã bật đồng bộ — đang tải lại…','success');setTimeout(()=>location.reload(),600);
  });
 }
};

/* =====================================================================
 * v6: Gemini AI (tra từ, trò chuyện, chấm phát âm) · sửa nhận dạng giọng nói
 *     · giọng đọc tốt hơn + nghe chậm · tối ưu trò chơi (vòng chơi, tổng kết)
 * ===================================================================== */
const GEM_KEY_STORE='linhlam_gemini_key';
const GEM_DEFAULT='gemini-2.5-flash';
const IS_MOBILE=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'');
const ROUND=10;
const GEM_NET_MSG='Trình duyệt không kết nối được tới máy chủ Gemini (Failed to fetch). Thường do: (1) trình chặn quảng cáo / Brave Shields / tiện ích bảo mật chặn “googleapis.com” — hãy tắt cho trang này; (2) mạng trường/công ty hoặc VPN chặn Google API — thử 4G; (3) đang mở app trong trình duyệt của Zalo/Messenger — hãy mở bằng Chrome/Safari.';

/* ---------- Ghi âm → WAV 16 kHz (để gửi Gemini) ---------- */
async function blobToWav16k(blob){
 const buf=await blob.arrayBuffer();const AC=window.AudioContext||window.webkitAudioContext;const ac=new AC();
 const audio=await new Promise((res,rej)=>{const p=ac.decodeAudioData(buf,res,rej);if(p&&p.then)p.then(res,rej);});
 const rate=16000,len=Math.max(1,Math.ceil(audio.duration*rate));const off=new OfflineAudioContext(1,len,rate);
 const src=off.createBufferSource();src.buffer=audio;src.connect(off.destination);src.start();const out=await off.startRendering();try{ac.close();}catch(e){}
 const pcm=out.getChannelData(0);let peak=0;for(let i=0;i<pcm.length;i++)peak=Math.max(peak,Math.abs(pcm[i]));const gain=peak>0.02&&peak<0.6?0.9/peak:1;
 const ab=new ArrayBuffer(44+pcm.length*2),v=new DataView(ab);const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
 w(0,'RIFF');v.setUint32(4,36+pcm.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,pcm.length*2,true);
 for(let i=0;i<pcm.length;i++){const s=Math.max(-1,Math.min(1,pcm[i]*gain));v.setInt16(44+i*2,s<0?s*0x8000:s*0x7fff,true);}
 return{blob:new Blob([ab],{type:'audio/wav'}),seconds:audio.duration,peak};
}
const blobToB64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(b);});

const BASE_RENDER_SCRAMBLE=app.renderScramble,BASE_SPEAK_RESULT=app.speakResultHtml,BASE_RENDER_CLOZE=app.renderCloze,BASE_SETTINGS3=app.openSettings,CLAUDE_LOOKUP=app.aiLookup,BASE_RENDER_AI=app.renderAI;

Object.assign(app,{
 /* ================= AI: chọn nhà cung cấp ================= */
 gemKey(){try{return cleanKey(localStorage.getItem(GEM_KEY_STORE)||'');}catch(e){return'';}},
 /* Gọi Gemini có dự phòng: header → ?key= → text/plain (không cần preflight) */
 async gemFetch(path,body){
  const key=this.gemKey();const base='https://generativelanguage.googleapis.com/v1beta/'+path;const sep=base.includes('?')?'&':'?';
  const tries=body?[
   ()=>fetch(base,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body}),
   ()=>fetch(base+sep+'key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body}),
   ()=>fetch(base+sep+'key='+encodeURIComponent(key),{method:'POST',body})]
  :[()=>fetch(base+sep+'key='+encodeURIComponent(key)),()=>fetch(base,{headers:{'x-goog-api-key':key}})];
  let last;for(const t of tries){try{return await t();}catch(e){last=e;}}
  const err=new Error(GEM_NET_MSG);err.net=true;err.cause=last;throw err;
 },
 aiProvider(){const p=this.data.prefs.aiProvider;if(p==='claude'&&this.aiKey())return'claude';if(this.gemKey())return'gemini';if(this.aiKey())return'claude';return'';},
 hasAI(){return!!this.aiProvider();},
 async geminiCall({system,contents,tools,json,temperature=0.3}){
  const key=this.gemKey();if(!key)throw new Error('Chưa có Gemini API key — mở Cài đặt để thêm.');
  const model=this.data.prefs.geminiModel||GEM_DEFAULT;
  const body={contents,generationConfig:{temperature,...(json?{responseMimeType:'application/json'}:{})}};
  if(system)body.systemInstruction={parts:[{text:system}]};if(tools)body.tools=tools;
  const r=await this.gemFetch(`models/${encodeURIComponent(model)}:generateContent`,JSON.stringify(body));
  const js=await r.json().catch(()=>({}));
  if(!r.ok){const msg=(js.error&&js.error.message)||r.statusText||'';
   if(r.status===400&&tools&&/tool|url.?context|google.?search|not supported|unsupported/i.test(msg))return this.geminiCall({system,contents,tools:tools.length>1?[tools[0]]:null,json,temperature});
   if(r.status===400&&json&&/mime|json/i.test(msg))return this.geminiCall({system,contents,tools,json:false,temperature});
   throw Object.assign(new Error(/API_KEY_INVALID|API key not valid/i.test(msg)?'Gemini API key không hợp lệ — kiểm tra lại trong Cài đặt.':r.status===429?'Đã hết lượt miễn phí tạm thời hoặc gửi quá nhanh — đợi khoảng 1 phút rồi thử lại.':r.status===404?`Không tìm thấy mô hình “${model}” — vào Cài đặt bấm “Kiểm tra key” để chọn mô hình khác.`:r.status===403?'Key không có quyền dùng Gemini API (hoặc khu vực bị chặn).':`Lỗi Gemini (${r.status}): ${msg}`),{status:r.status,raw:msg,details:(js.error&&js.error.details)||[],model});}
  const cand=(js.candidates||[])[0];if(!cand)throw new Error(js.promptFeedback&&js.promptFeedback.blockReason?'Gemini từ chối nội dung này.':'Gemini không trả lời — thử lại.');
  const text=((cand.content&&cand.content.parts)||[]).filter(p=>p.text&&!p.thought).map(p=>p.text).join('');
  const src=[];const gm=cand.groundingMetadata||cand.grounding_metadata;((gm&&(gm.groundingChunks||gm.grounding_chunks))||[]).forEach(ch=>{const w=ch.web;if(w&&w.uri)src.push({url:w.uri,title:w.title||w.uri});});
  const um=cand.urlContextMetadata||cand.url_context_metadata;((um&&(um.urlMetadata||um.url_metadata))||[]).forEach(m=>{const u=m.retrievedUrl||m.retrieved_url;const st=String(m.urlRetrievalStatus||m.url_retrieval_status||'');if(u&&/SUCCESS/i.test(st))src.push({url:u,title:u,ctx:true});});
  return{text,sources:src};
 },
 async aiAsk(system,user,maxTokens=900){
  if(this.aiProvider()==='gemini'){const r=await this.geminiCall({system,contents:[{role:'user',parts:[{text:user}]}]});return r.text;}
  const content=await this.aiCall({system,messages:[{role:'user',content:user}],max_tokens:maxTokens});return content.filter(b=>b.type==='text').map(b=>b.text).join('\n');
 },
 async listGeminiModels(){
  const r=await this.gemFetch('models?pageSize=200');const js=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(/API key not valid|API_KEY_INVALID/i.test(JSON.stringify(js))?'Gemini API key không hợp lệ.':'Không đọc được danh sách mô hình ('+r.status+').');
  const ms=(js.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace(/^models\//,'')).filter(n=>/^gemini/.test(n)&&!/(embed|tts|image|live|audio|vision|aqa|robotics|computer|native)/i.test(n));
  const ver=n=>{const m=n.match(/gemini-(\d+(?:\.\d+)?)/);return m?parseFloat(m[1]):0;};
  const rank=n=>(/-flash$/.test(n)?3000:/flash-lite$/.test(n)?2000:/flash-latest$/.test(n)?2500:/-pro$/.test(n)?1000:/flash/.test(n)?500:0)+ver(n)*10-(/preview|exp/.test(n)?400:0);
  return ms.sort((a,b)=>rank(b)-rank(a));
 },

 /* ================= AI tra từ điển bằng Gemini ================= */
 aiLookup(where){if(this.aiProvider()==='claude')return CLAUDE_LOOKUP.call(this,where);return this.geminiLookup(where);},
 async geminiLookup(where){
  const q=($('ai-q-'+where)||{}).value;if(!q||!q.trim()||this.aiBusy)return;const query=q.trim();const out=$('ai-out-'+where);
  this.aiBusy=true;out.innerHTML=`<div class="card p-4 text-sm text-brand-600"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Gemini đang đọc Cambridge & Oxford cho “${esc(query)}”…</div>`;
  try{
   const single=/^[a-z][a-z' -]{0,40}$/i.test(query)&&query.split(/\s+/).length<=4;const slug=query.toLowerCase().trim().replace(/\s+/g,'-');
   const urls=single?[cambridgeUrl(query),`https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(slug)}`,oxfordUrl(query)]:[];
   const user=single?`Tra từ/cụm từ: "${query}".\nĐọc các trang từ điển sau bằng công cụ URL context:\n${urls.join('\n')}`:`${query}\n\n(Chỉ dùng nguồn từ dictionary.cambridge.org và oxfordlearnersdictionaries.com — khi tìm kiếm hãy thêm "site:dictionary.cambridge.org OR site:oxfordlearnersdictionaries.com".)`;
   const sys=this.AI_SYS.replace('Always call the web_search tool first.','Read the given Cambridge/Oxford URLs with the url_context tool (and use google_search limited to those two sites if needed).');
   const r=await this.geminiCall({system:sys,contents:[{role:'user',parts:[{text:user}]}],tools:[{url_context:{}},{google_search:{}}],temperature:0.2});
   let text=r.text||'';let data=null;const m=text.match(/```json\s*([\s\S]*?)```/)||text.match(/(\{[\s\S]*"term"[\s\S]*\})\s*$/);if(m){try{data=JSON.parse(m[1]);}catch(e){}text=text.replace(m[0],'').trim();}
   const okTitle=t=>/cambridge\.org|oxfordlearnersdictionaries\.com/i.test(t||'');
   const seen=new Set(),sources=[];const add=(u,t)=>{const su=safeHttpUrl(u);if(!su||seen.has(su))return;seen.add(su);sources.push([su,t||su]);};
   r.sources.forEach(s=>{if(isAllowedDictUrl(s.url))add(s.url,s.ctx?(s.url.includes('cambridge')?'Cambridge Dictionary — '+query:'Oxford Learner’s Dictionaries — '+query):s.title);else if(okTitle(s.title)&&safeHttpUrl(s.url))add(s.url,s.title);});
   if(data&&Array.isArray(data.sources))data.sources.forEach(u=>{if(isAllowedDictUrl(u))add(u,u.includes('cambridge')?'Cambridge Dictionary — '+(data.term||query):'Oxford Learner’s Dictionaries — '+(data.term||query));});
   this.aiLast={where,query,text,data,sources,provider:'Gemini'};
   const h=this.data.prefs.aiHistory||[];this.data.prefs.aiHistory=[query,...h.filter(x=>x!==query)].slice(0,12);this.save();
   out.innerHTML=this.aiResultHtml(this.aiLast,where);
  }catch(e){out.innerHTML=`<div class="rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 p-3 text-sm">${esc(e.message)}</div>`;}
  finally{this.aiBusy=false;}
 },

 /* ================= Trò chuyện trực tiếp với trợ lý ================= */
 aiTab:'dict',
 renderAI(){
  const t=this.aiTab;
  $('view-ai').innerHTML=`<div class="max-w-3xl mx-auto space-y-4">
   <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-sm font-semibold"><button class="seg flex items-center gap-1.5 ${t==='dict'?'on':''}" onclick="app.aiTab='dict';app.renderAI()">${ico('dict','w-5 h-5')}Tra từ điển</button><button class="seg flex items-center gap-1.5 ${t==='chat'?'on':''}" onclick="app.aiTab='chat';app.renderAI()">${ico('chat','w-5 h-5')}Trò chuyện với trợ lý</button></div>
   ${t==='dict'?`<div class="card p-4 sm:p-6">${this.aiPanelHtml('page')}</div>`:this.chatHtml()}
  </div>`;
  if(t==='dict'&&this.aiLast&&this.aiLast.where==='page'&&!this.aiLast.quick)$('ai-out-page').innerHTML=this.aiResultHtml(this.aiLast,'page');
  if(t==='chat'){const box=$('chat-box');if(box)box.scrollTop=box.scrollHeight;}
 },
 chatHtml(){
  const msgs=this.data.prefs.chat||[];const has=this.hasAI();const prov=this.aiProvider();
  const chips=['Giải thích cách dùng "affect" và "effect"','Đặt 3 câu ví dụ với từ tariff','Kiểm tra tôi 5 từ tôi hay sai','Mẹo phát âm âm /θ/ cho người Việt','Lập kế hoạch ôn thi IELTS 2 tuần'];
  return`<div class="card flex flex-col h-[calc(100dvh-18rem)] md:h-[34rem] overflow-hidden">
   <div class="px-4 py-3 border-b border-slate-100 dark:border-ink-line flex items-center gap-3">${ico('ai','w-9 h-9')}<div class="flex-1 min-w-0"><p class="font-semibold">Trợ lý Gemini trực tiếp</p><p class="text-xs text-slate-500">${this.gemKey()?`Đang dùng ${app.aiLabel()} · trò chuyện trực tiếp trên web`:'Nhập Gemini key bên dưới để trò chuyện trực tiếp ngay trên web'}</p></div>${msgs.length?`<button class="btn-soft text-xs py-1.5" onclick="app.clearChat()"><i class="fa-solid fa-eraser"></i>Xóa</button>`:''}<button class="btn-soft text-xs py-1.5" onclick="app.openSettings('ai')" title="Cài đặt AI"><i class="fa-solid fa-gear"></i></button></div>
   ${this.gemKey()||this.aiKey()?'':`<div class="px-4 py-2.5 bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-500/30 flex flex-wrap items-center gap-2 text-xs"><span class="text-amber-800 dark:text-amber-200">Dán <b>Gemini API key</b> (<a class="underline font-semibold" target="_blank" rel="noopener noreferrer" href="https://aistudio.google.com/apikey">lấy miễn phí tại đây</a>) để chat trực tiếp:</span><input id="inline-chat-gkey" type="password" class="input py-1 px-2 text-xs font-mono flex-1 min-w-[10rem]" placeholder="AIzaSy..." data-enter-act="quick-save-gem"><button type="button" class="btn-primary text-xs py-1 px-2.5" data-act="quick-save-gem" data-inp="inline-chat-gkey">Kết nối</button></div>`}
   <div id="chat-box" class="flex-1 overflow-y-auto p-4 space-y-3">
    ${msgs.length?msgs.map(m=>m.role==='user'?`<div class="flex justify-end"><div class="max-w-[85%] rounded-2xl rounded-br-md bg-brand-600 text-white px-3.5 py-2 text-sm whitespace-pre-wrap">${esc(m.text)}</div></div>`:(()=>{const sLinks=(m.sources||[]).map(s=>({url:safeHttpUrl(s.url),title:s.title})).filter(s=>!!s.url);return`<div class="flex gap-2"><div class="shrink-0">${ico('ai','w-7 h-7')}</div><div class="max-w-[88%] rounded-2xl rounded-bl-md bg-slate-100 dark:bg-white/5 px-3.5 py-2 text-sm leading-relaxed">${mdLite(m.text)}${sLinks.length?`<div class="mt-2 pt-2 border-t border-slate-200 dark:border-ink-line text-xs space-y-0.5"><p class="font-semibold text-slate-500">Nguồn</p>${sLinks.map((s,i)=>`<a class="block text-brand-600 dark:text-brand-400 hover:underline truncate" target="_blank" rel="noopener noreferrer" href="${esc(s.url)}">${i+1}. ${esc(s.title)}</a>`).join('')}</div>`:''}</div></div>`;})()).join(''):`<div class="text-center text-sm text-slate-500 py-6 space-y-3">${ico('chat','w-12 h-12 mx-auto')}<p>Hỏi bất cứ điều gì về từ vựng, ngữ pháp, phát âm hay cách học.<br>Trợ lý trả lời bằng tiếng Việt và ghi nguồn khi tra cứu.</p></div>`}
    ${this.chatBusy?`<div class="flex gap-2 items-center text-sm text-slate-500">${ico('ai','w-7 h-7')}<i class="fa-solid fa-spinner fa-spin"></i> Đang trả lời…</div>`:''}
   </div>
   ${!msgs.length&&has?`<div class="px-4 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar">${chips.map(c=>`<button type="button" class="chip bg-slate-500/10 py-1.5 px-2.5 text-xs whitespace-nowrap hover:bg-brand-500/20" data-act="send-chat-chip" data-text="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}
   <div class="p-3 border-t border-slate-100 dark:border-ink-line">${has?`<form class="flex gap-2" onsubmit="event.preventDefault();app.sendChat()"><textarea id="chat-in" rows="1" class="input resize-none py-2.5" placeholder="Nhập câu hỏi… (Enter để gửi)" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();app.sendChat();}"></textarea><button class="btn-primary whitespace-nowrap" ${this.chatBusy?'disabled':''}>Gửi</button></form>`:`<button class="btn-primary w-full" onclick="app.openSettings('ai')">${ico('key','w-5 h-5')}Thêm Gemini API key (miễn phí) để trò chuyện</button>`}</div>
  </div>`;
 },
 clearChat(){this.data.prefs.chat=[];this.save();this.renderAI();},
 chatContext(){
  const all=this.allCards(),seen=all.filter(c=>c.srs.seen);const weak=seen.filter(c=>c.srs.wrong>0).sort((a,b)=>b.srs.wrong-a.srs.wrong).slice(0,10).map(c=>`${c.term} (${plainDef(c.definition)})`);
  const p=this.data.prefs.plan;const pron=all.filter(c=>c.pron.tries&&c.pron.best<75).slice(0,8).map(c=>c.term);
  return`Learner profile: Vietnamese learner of English. ${p?`Current level ${p.from}, target ${p.to}, goal ${p.goal}, ${p.minutes} min/day.`:''} Words learned: ${seen.length}. Words due for review today: ${all.filter(isDue).length}. Frequently wrong words: ${weak.join('; ')||'none yet'}. Words with weak pronunciation: ${pron.join(', ')||'none yet'}.`;
 },
 async sendChat(text){
  if(this.chatBusy)return;const inp=$('chat-in');text=(text||(inp&&inp.value)||'').trim();if(!text)return;
  const msgs=this.data.prefs.chat=this.data.prefs.chat||[];msgs.push({role:'user',text});this.chatBusy=true;this.renderAI();
  const sys=`You are "Trợ lý Linh&Lâm", a friendly, concise English tutor for Vietnamese learners. Reply in Vietnamese (keep English words/examples in English, add IPA when helpful). Use short paragraphs and bullet lists. When you state dictionary facts (meanings, IPA, CEFR, usage), prefer Cambridge Dictionary or Oxford Learner's Dictionaries and search them if unsure; never invent sources. When asked to quiz the learner, ask one question at a time and wait for the answer. ${this.chatContext()}`;
  try{
   let reply,sources=[];
   if(this.aiProvider()==='gemini'){
    const contents=msgs.slice(-20).map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.text}]}));
    const r=await this.geminiCall({system:sys,contents,tools:[{google_search:{}}],temperature:0.6});reply=r.text||'(Không có nội dung)';
    const seen=new Set();r.sources.forEach(s=>{if(!seen.has(s.url)){seen.add(s.url);sources.push({url:s.url,title:s.title});}});
   }else if(this.aiProvider()==='bridge'){reply=await this.bridgeChat(sys,msgs);
   }else{
    const content=await this.aiCall({system:sys,messages:msgs.slice(-20).map(m=>({role:m.role==='user'?'user':'assistant',content:m.text})),max_tokens:1200});reply=content.filter(b=>b.type==='text').map(b=>b.text).join('\n');
   }
   msgs.push({role:'model',text:reply,sources:sources.slice(0,6)});
  }catch(e){if(e&&e.cancel){const u=msgs.pop();this.chatBusy=false;this.renderAI();const i=$('chat-in');if(i&&u)i.value=u.text;return;}msgs.push({role:'model',text:'Lỗi: '+e.message});}
  this.data.prefs.chat=msgs.slice(-40);this.chatBusy=false;this.save();if(this.view==='ai'&&this.aiTab==='chat')this.renderAI();
 },

 /* ================= Cài đặt: AI (Gemini/Claude) + giọng đọc ================= */
 openSettings(section){
  BASE_SETTINGS3.call(this,section);
  const body=document.querySelector('#modal-root .modal-body');if(!body)return;
  const old=$('set-key');const oldSec=old&&old.closest('.space-y-2');const voiceOld=body.querySelector('button[onclick*="setAccent(\'uk\');app.openSettings()"]');const voiceSec=voiceOld&&voiceOld.closest('.space-y-2');
  const gk=this.gemKey(),ck=this.aiKey(),prov=this.aiProvider();const models=this.data.prefs.geminiModels||[];const cur=this.data.prefs.geminiModel||GEM_DEFAULT;
  const ai=document.createElement('div');ai.className='space-y-3';ai.id='set-ai';
  ai.innerHTML=`<div class="flex items-center gap-2">${ico('ai','w-7 h-7')}<h3 class="font-semibold">Trợ lý AI</h3>${prov?`<span class="chip bg-emerald-500/15 text-emerald-600">Đang dùng ${app.aiLabel()}</span>`:''}</div>
   <p class="text-sm text-slate-500">Dùng cho: tra từ Oxford/Cambridge có ghi nguồn, trò chuyện trực tiếp, chấm phát âm chi tiết, gợi ý kế hoạch học.</p>
   <div class="rounded-xl bg-slate-50 dark:bg-white/5 p-3 space-y-2">
    <p class="text-sm font-semibold">Gemini (khuyên dùng — có gói miễn phí)</p>
    <p class="text-xs text-slate-500">Lấy key miễn phí: vào <a class="text-brand-600 underline" target="_blank" rel="noopener noreferrer" href="https://aistudio.google.com/apikey">aistudio.google.com/apikey</a> → <b>Create API key</b> → sao chép và dán vào đây.</p>
    <input id="set-gkey" type="password" autocomplete="off" class="input font-mono" value="${esc(gk)}" placeholder="AIza…">
    <label class="label">Mô hình</label><select id="set-gmodel" class="input">${(models.length?models:[cur]).map(m=>`<option ${m===cur?'selected':''}>${esc(m)}</option>`).join('')}</select>
    <div class="flex flex-wrap gap-2"><button type="button" class="btn-primary" onclick="app.saveGemini()">${ico('save','w-5 h-5')}Lưu & kiểm tra key</button>${gk?`<button type="button" class="btn-soft text-rose-600" data-act="clear-gem-key">Xóa key</button>`:''}</div><p id="gem-msg" class="text-sm"></p>
   </div>
   <details class="rounded-xl bg-slate-50 dark:bg-white/5 p-3" ${ck?'open':''}><summary class="cursor-pointer text-sm font-semibold">Claude (tùy chọn)</summary><div class="mt-2 space-y-2">
    <input id="set-key" type="password" autocomplete="off" class="input font-mono" value="${esc(ck)}" placeholder="sk-ant-…"><select id="set-model" class="input">${AI_MODELS.map(([v,l])=>`<option value="${v}" ${this.data.prefs.aiModel===v?'selected':''}>${l}</option>`).join('')}</select>
    <div class="flex gap-2"><button class="btn-soft" onclick="app.saveSettings()">Lưu</button><button class="btn-soft" onclick="app.testAI()">Kiểm tra</button></div><p id="set-msg" class="text-sm"></p></div></details>
   ${gk&&ck?`<label class="block"><span class="label">Ưu tiên dùng</span><select class="input" onchange="app.data.prefs.aiProvider=this.value;app.save();app.openSettings('ai')"><option value="gemini" ${prov==='gemini'?'selected':''}>Gemini</option><option value="claude" ${prov==='claude'?'selected':''}>Claude</option></select></label>`:''}
   <p class="text-[11px] text-slate-400"><i class="fa-solid fa-lock mr-1"></i>Key chỉ lưu trong trình duyệt của thiết bị này, không đồng bộ và chỉ gửi tới máy chủ của Google/Anthropic.</p>`;
  if(oldSec)oldSec.replaceWith(ai);else body.prepend(ai);
  const vs=document.createElement('div');vs.className='space-y-3 border-t border-slate-200 dark:border-ink-line pt-4';vs.id='set-voice';vs.innerHTML=this.voiceSettingsHtml();
  if(voiceSec)voiceSec.replaceWith(vs);else ai.after(vs);
  if(section==='ai')setTimeout(()=>ai.scrollIntoView({behavior:'smooth'}),60);
  if(section==='voice')setTimeout(()=>vs.scrollIntoView({behavior:'smooth'}),60);
 },
 async saveGemini(){
  const raw=$('set-gkey').value;const k=cleanKey(raw);const msg=$('gem-msg');
  if(!k){msg.innerHTML='<span class="text-rose-600">Hãy dán Gemini API key.</span>';return;}
  if(typeof FIREBASE_CONFIG!=='undefined'&&FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey===k){msg.innerHTML='<span class="text-rose-600">Đây là apiKey của Firebase (đồng bộ), không phải key Gemini. Hãy tạo key tại aistudio.google.com/apikey.</span>';return;}
  try{localStorage.setItem(GEM_KEY_STORE,k);}catch(e){}$('set-gkey').value=k;
  msg.innerHTML='<span class="text-brand-600"><i class="fa-solid fa-spinner fa-spin"></i> Đang kiểm tra…</span>';
  let ms=null,listErr=null;try{ms=await this.listGeminiModels();}catch(e){listErr=e;}
  if(listErr&&!listErr.net&&/không hợp lệ/.test(listErr.message)){msg.innerHTML=`<span class="text-rose-600">${esc(listErr.message)} Kiểm tra lại: key phải sao chép từ aistudio.google.com/apikey (bắt đầu bằng “AIza”).</span>`;return;}
  if(ms&&ms.length){this.data.prefs.geminiModels=ms;const sel=$('set-gmodel').value;if(['auto','flash','lite','pro'].includes(sel))this.data.prefs.geminiChoice=sel;this.data.prefs.geminiModel=ms.includes(sel)?sel:ms[0];}
  const prevProv=this.data.prefs.aiProvider;this.data.prefs.aiProvider='gemini';this.save();
  try{const r=await this.geminiCall({contents:[{role:'user',parts:[{text:'Trả lời đúng một chữ: OK'}]}]});
   this.openSettings('ai');const m2=$('gem-msg');if(m2)m2.innerHTML=`<span class="text-emerald-600"><i class="fa-solid fa-circle-check"></i> Key hoạt động · mô hình ${esc(this.data.prefs.geminiModel||GEM_DEFAULT)} (${esc((r.text||'').trim().slice(0,10))})</span>`;}
  catch(e){if(![429,500,502,503,504].includes(e.status)){this.data.prefs.aiProvider=prevProv;this.save();}if(e.kind==='busy'||e.kind==='rpm'||e.kind==='day'){msg.innerHTML=`<span class="text-amber-600"><i class="fa-solid fa-circle-check"></i> Key hợp lệ và đã lưu. ${esc(e.message)}</span>`;return;}const test=`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(k)}`;
   msg.innerHTML=`<div class="text-rose-600 space-y-1.5"><p>${esc(e.message)}</p>${e.net?`<p class="text-slate-500">Kiểm tra nhanh: <a class="underline text-brand-600" target="_blank" rel="noopener noreferrer" href="${esc(safeHttpUrl(test))}">mở link này</a> trong tab mới. Nếu thấy chữ <code>"models"</code> thì key và mạng đều ổn → nguyên nhân là tiện ích/trình chặn trong trình duyệt. Nếu không mở được → mạng đang chặn Google API.</p>`:''}</div>`;}
 },
 /* ================= Giọng đọc hay hơn ================= */
 voiceList(lang){if(!('speechSynthesis' in window))return[];const code=lang==='us'?'en-us':'en-gb';return speechSynthesis.getVoices().filter(v=>v.lang.replace('_','-').toLowerCase()===code).sort((a,b)=>this.voiceScore(b)-this.voiceScore(a));},
 voiceScore(v){const n=v.name||'';let s=0;if(/natural|neural/i.test(n))s+=120;if(/online/i.test(n))s+=30;if(/google/i.test(n))s+=70;if(/premium|enhanced|siri/i.test(n))s+=80;if(/(sonia|ryan|libby|maisie|thomas|aria|jenny|guy|ana|andrew|emma|brian|ava|daniel|serena|kate|oliver|samantha|allison|evan|nathan|zoe|tom)/i.test(n))s+=25;if(/(compact|espeak|robot|novelty|bad news|bells|bubbles|jester|whisper|zarvox|trinoids|albert|cellos|wobble|organ|boing|superstar|grandma|grandpa|rocko|shelley|flo|reed|eddy|sandy)/i.test(n))s-=200;return s;},
 pickVoice(lang){
  if(!('speechSynthesis' in window))return null;
  if(lang==='vi'){const vs=speechSynthesis.getVoices().filter(v=>/^vi/i.test(v.lang));return vs.sort((a,b)=>this.voiceScore(b)-this.voiceScore(a))[0]||null;}
  const pref=(this.data.prefs.voices||{})[lang];const list=this.voiceList(lang);
  if(pref){const v=list.find(x=>x.name===pref);if(v)return v;}
  return list[0]||speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)).sort((a,b)=>this.voiceScore(b)-this.voiceScore(a))[0]||null;
 },
 tts(text,lang,rate){
  if(!('speechSynthesis' in window)||!text)return;lang=lang||this.accent;speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(String(text).replace(/\[[^\]]*\]/g,' '));u.lang=lang==='us'?'en-US':lang==='vi'?'vi-VN':'en-GB';const v=this.pickVoice(lang);if(v)u.voice=v;
  u.rate=rate||(lang==='vi'?1:(this.data.prefs.rate||0.9));u.pitch=1;setTimeout(()=>speechSynthesis.speak(u),30);
 },
 async playCardAudio(c,acc,slow){
  acc=acc||this.accent;if(!c)return;const rate=slow?0.65:null;
  if(/\s/.test(c.term.trim())||this.data.prefs.preferRecording===false)return this.tts(c.term,acc,rate||undefined);
  if(!(c.audio&&c.audio.checked))await this.enrichAudio(c);
  const a=c.audio||{};const url=a[acc]||(!a.uk&&!a.us?a.any:'');
  if(url){try{const au=new Audio(url);if(slow){au.playbackRate=0.7;au.preservesPitch=true;}await au.play();return;}catch(e){}}
  this.tts(c.term,acc,rate||undefined);
 },
 saySlow(id,acc){this.playCardAudio(this.findCard(id)||(this.reviewSet&&this.reviewSet.cards.find(x=>x.id===id))||(this.spk&&this.spk.list.find(x=>x.id===id)),acc||this.accent,true);},
 ipaRowHtml(c,center=true){
  const b=(acc,ipa)=>`<button type="button" data-act="say" data-id="${esc(c.id)}" data-acc="${esc(acc)}" data-stop="1" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white transition text-sm" title="Nghe giọng ${acc==='uk'?'Anh – Anh':'Anh – Mỹ'}"><span class="text-[10px] font-bold opacity-60">${acc.toUpperCase()}</span><span class="ipa">${esc(ipa||'—')}</span><i class="fa-solid fa-volume-high text-xs"></i></button>`;
  return`<div class="flex flex-wrap ${center?'justify-center':''} gap-2">${b('uk',c.ipaUK)}${b('us',c.ipaUS)}<button type="button" data-act="say-slow" data-id="${esc(c.id)}" data-stop="1" title="Nghe chậm để bắt chước" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-emerald-600 hover:text-white transition text-xs font-semibold">${ico('slow','w-5 h-5')}Chậm</button></div>`;
 },
 voiceSettingsHtml(){
  const opt=lang=>{const list=this.voiceList(lang);const pref=(this.data.prefs.voices||{})[lang]||'';if(!list.length)return'<option value="">(Thiết bị chưa có giọng này)</option>';return`<option value="" ${!pref?'selected':''}>Tự chọn giọng tốt nhất (${esc(list[0].name)})</option>`+list.slice(0,25).map(v=>`<option value="${esc(v.name)}" ${pref===v.name?'selected':''}>${esc(v.name)}${this.voiceScore(v)>=100?' ★':''}</option>`).join('');};
  const r=this.data.prefs.rate||0.9;
  return`<div class="flex items-center gap-2">${ico('pron','w-7 h-7')}<h3 class="font-semibold">Giọng đọc & phát âm</h3></div>
   <label class="flex items-center gap-2 text-sm"><input type="checkbox" class="w-4 h-4 accent-indigo-600" ${this.data.prefs.preferRecording!==false?'checked':''} onchange="app.data.prefs.preferRecording=this.checked;app.save()">Ưu tiên <b>bản ghi người bản xứ</b> (từ điển mở) khi có</label>
   <div class="grid sm:grid-cols-2 gap-3">${['uk','us'].map(l=>`<label class="block"><span class="label">Giọng máy ${l==='uk'?'Anh – Anh':'Anh – Mỹ'}</span><div class="flex gap-2"><select class="input text-xs" data-voice-lang="${esc(l)}">${opt(l)}</select><button type="button" class="btn-icon" title="Nghe thử" aria-label="Nghe thử giọng ${l.toUpperCase()}" data-act="tts" data-text="Pronunciation practice makes perfect." data-acc="${esc(l)}"><i class="fa-solid fa-volume-high"></i></button></div></label>`).join('')}</div>
   <label class="block"><span class="label">Tốc độ đọc</span><select class="input" onchange="app.data.prefs.rate=parseFloat(this.value);app.save()">${[[0.75,'Chậm'],[0.9,'Vừa (khuyên dùng)'],[1,'Bình thường']].map(([v,l])=>`<option value="${v}" ${r===v?'selected':''}>${l}</option>`).join('')}</select></label>
   <p class="text-xs text-slate-500">Mẹo: giọng có dấu ★ (Natural/Neural, Google, Premium) nghe tự nhiên và rõ nhất. Trên Windows dùng trình duyệt <b>Edge</b> sẽ có thêm giọng “Natural” rất hay; trên iPhone vào Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói để tải giọng “Nâng cao”.</p>
   <div class="flex flex-wrap gap-2"><button type="button" class="btn-soft ${this.accent==='uk'?'ring-2 ring-brand-500':''}" onclick="app.setAccent('uk');app.openSettings('voice')">Mặc định UK</button><button type="button" class="btn-soft ${this.accent==='us'?'ring-2 ring-brand-500':''}" onclick="app.setAccent('us');app.openSettings('voice')">Mặc định US</button><button type="button" class="btn-soft" onclick="app.toggleSound();app.openSettings('voice')">Hiệu ứng âm: ${this.data.prefs.sound?'Bật':'Tắt'}</button></div>`;
 },
 setVoice(l,name){const v=this.data.prefs.voices=this.data.prefs.voices||{};v[l]=name;this.save();this.tts('Hello, let us practise English pronunciation.',l);},

 /* ================= Phát âm: sửa nhận dạng + Shadowing cả câu + Task 2 + Gemini ================= */
 pronMode(){const m=this.data.prefs.pronMode;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(m==='ai'&&this.gemKey())return'ai';if(m==='sr'&&SR)return'sr';return this.gemKey()?'ai':SR?'sr':'none';},
 setPronMode(m){this.data.prefs.pronMode=m;this.save();this.spk.result=null;this.renderSpeak();},
 setSpeakScope(sc){this.speakScope=sc==='sentence'?'sentence':'word';if(this.spk)this.spk.result=null;this.renderSpeak();},
 task2BoxHtml(c){
  const draft=this.t2Drafts[c.id]||'';
  const fb=this.t2Feedback[c.id]||null;
  const fam=Object.entries(c.family||{}).filter(([,v])=>v).map(([k,v])=>`${k}: ${v}`).join(' · ');
  const fbHtml=fb?(fb.loading?`<p class="text-xs text-brand-600"><i class="fa-solid fa-spinner fa-spin mr-1"></i>Đang chấm câu theo tiêu chí IELTS Task 2…</p>`
   :fb.ai?`<div class="rounded-xl bg-slate-50 dark:bg-white/5 p-3 text-sm space-y-1"><p class="text-xs font-semibold uppercase tracking-wide text-brand-600">Nhận xét từ AI (${esc(this.aiLabel())})</p><div>${mdLite(fb.ai)}</div></div>`
   :fb.error?`<p class="text-xs text-rose-600">${esc(fb.error)}</p>`
   :`<div class="rounded-xl bg-slate-50 dark:bg-white/5 p-3 space-y-2 text-xs">
      <div class="flex items-center justify-between"><span class="font-semibold">Tự kiểm tra nhanh (offline)</span><b class="${fb.score>=80?'text-emerald-600':fb.score>=55?'text-amber-600':'text-rose-600'}">${fb.score}/100 · ${fb.wordCount} từ</b></div>
      <ul class="space-y-1">${fb.checks.map(ch=>`<li class="flex items-start gap-1.5 ${ch.ok?'text-emerald-700 dark:text-emerald-300':'text-slate-600 dark:text-slate-300'}"><span>${ch.ok?'✓':'•'}</span><span>${esc(ch.label)}</span></li>`).join('')}</ul>
    </div>`):'';
  return`<div class="card p-4 sm:p-5 text-left space-y-3">
   <div class="flex flex-wrap items-center justify-between gap-2">
    <div><h3 class="font-semibold text-base">Đặt 1 câu IELTS Task 2</h3><p class="text-xs text-slate-500">Áp dụng từ <b class="text-slate-800 dark:text-slate-100">${esc(c.term)}</b>${fam?` (${esc(fam)})`:''} vào một câu học thuật hoàn chỉnh (12–35 từ).</p></div>
    <span class="chip bg-slate-500/10 text-slate-500">Collocation &amp; Writing</span>
   </div>
   ${c.note?`<p class="text-xs text-slate-500 italic">Câu mẫu tham khảo: “${highlightTerm(c.note,c.term)}”</p>`:''}
   <textarea id="t2-input" rows="2" class="input text-sm" placeholder="VD: Although rapid urbanisation brings economic growth, it can exacerbate ${esc(c.term)} in major cities.">${esc(draft)}</textarea>
   <div class="flex flex-wrap items-center gap-2">
    <button type="button" class="btn-soft text-xs py-1.5" data-act="t2-check-offline"><i class="fa-solid fa-check"></i>Tự kiểm tra (offline)</button>
    <button type="button" class="btn-primary text-xs py-1.5" ${this.hasAI()?'':'disabled'} data-act="t2-check-ai">${ico('ai','w-4 h-4')}Chấm band bằng AI</button>
    ${this.hasAI()?'':`<span class="text-[11px] text-slate-400">Thêm API key trong Cài đặt để AI sửa collocation &amp; nâng band.</span>`}
   </div>
   <div id="t2-feedback">${fbHtml}</div>
  </div>`;
 },
 checkTask2Offline(){
  const S=this.spk,c=S&&S.list[S.i];if(!c)return;
  const txt=($('t2-input')?$('t2-input').value:this.t2Drafts[c.id]||'').trim();
  if(!txt)return this.toast('Hãy viết 1 câu tiếng Anh trước đã','error');
  this.t2Drafts[c.id]=txt;
  this.t2Feedback[c.id]=evaluateTask2Sentence(txt,c);
  this.renderSpeak();
 },
 async checkTask2AI(){
  const S=this.spk,c=S&&S.list[S.i];if(!c||!this.hasAI())return;
  const txt=($('t2-input')?$('t2-input').value:this.t2Drafts[c.id]||'').trim();
  if(!txt)return this.toast('Hãy viết 1 câu tiếng Anh trước đã','error');
  this.t2Drafts[c.id]=txt;
  this.t2Feedback[c.id]={loading:true};
  this.renderSpeak();
  try{
   const sys='Bạn là giám khảo IELTS Writing Task 2 chấm câu cho học viên Việt Nam. Trả lời bằng tiếng Việt ngắn gọn (tối đa 120 từ), gồm 3 gạch đầu dòng: 1) Điểm ngữ pháp & cách dùng từ/collocation; 2) Gợi ý sửa lỗi nếu có; 3) 1 phiên bản nâng band 7.5–8.0 tự nhiên.';
   const user=`Target word: "${c.term}" (${c.pos||'word'} — ${plainDef(c.definition)}).\nLearner sentence: "${txt}"`;
   const ans=(await this.aiAsk(sys,user,500)).trim();
   this.t2Feedback[c.id]={ai:ans};
  }catch(e){
   this.t2Feedback[c.id]={error:e.message||'Không gọi được AI'};
  }
  if(this.view==='study'&&this.mode==='speak')this.renderSpeak();
 },
 renderSpeak(){
  const S=this.spk,c=S.list[S.i];if(!c)return;const mode=this.pronMode();const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const hasSent=!!(c.note&&c.note.trim());
  const scope=(this.speakScope==='sentence'&&hasSent)?'sentence':'word';
  if(this.speakScope==='sentence'&&!hasSent)this.speakScope='word';
  const syl=syllables(this.accent==='us'?c.ipaUS:c.ipaUK);
  const sylHtml=syl.length>1?`<div class="flex justify-center flex-wrap items-center gap-1 text-lg ipa">${syl.map(x=>`<span class="px-2 py-0.5 rounded-lg ${x.st===1?'bg-brand-600 text-white font-semibold':x.st===2?'bg-brand-500/15 text-brand-700 dark:text-brand-300':'bg-slate-100 dark:bg-white/5'}">${esc(x.t)}</span>`).join('<span class="text-slate-300">·</span>')}</div><p class="text-[11px] text-slate-400">Ô tô đậm = âm tiết nhấn trọng âm chính</p>`:'';
  const avg=S.session.length?Math.round(S.session.reduce((a,b)=>a+b,0)/S.session.length):null;const R=this.rec||{};
  const status=R.active?(R.mode==='ai'?(R.phase==='analyse'?'Gemini đang chấm điểm…':'Đang ghi âm… đọc to, rõ — tự dừng khi bạn ngừng nói'):'Đang nghe… đọc to, rõ'):(mode==='none'?'Trình duyệt này không có nhận dạng giọng nói':(scope==='sentence'?'1) Nghe cả câu mẫu  2) Nhấn micro và đọc nối theo nhịp':'1) Nghe mẫu (có nút Chậm)  2) Nhấn micro và đọc to'));
  const sTips=scope==='sentence'?shadowingTips(c.note,c.term):[];
  $('mode-body').innerHTML=`<div class="max-w-2xl mx-auto space-y-4">
   <div class="card p-3 flex flex-wrap items-center justify-between gap-2 text-sm">
    <div class="flex flex-wrap items-center gap-2">
     <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold"><button type="button" class="seg ${this.accent==='uk'?'on':''}" onclick="app.setAccent('uk')">Giọng UK</button><button type="button" class="seg ${this.accent==='us'?'on':''}" onclick="app.setAccent('us')">Giọng US</button></div>
     <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold"><button type="button" class="seg ${scope==='word'?'on':''}" data-act="set-speak-scope" data-v="word">Từ đơn</button><button type="button" class="seg ${scope==='sentence'?'on':''}" ${hasSent?'':'disabled title="Từ này chưa có câu ví dụ"'} data-act="set-speak-scope" data-v="sentence">Shadowing cả câu</button></div>
    </div>
    <div class="flex flex-wrap items-center gap-2">
     <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold"><button type="button" class="seg ${mode==='ai'?'on':''}" data-act="set-pron-mode" data-v="ai" title="Gemini nghe bản ghi và chấm từng âm">${ico('ai','w-4 h-4')} Gemini AI</button><button type="button" class="seg ${mode==='sr'?'on':''}" ${SR?'':'disabled'} data-act="set-pron-mode" data-v="sr" title="Nhận dạng giọng nói của trình duyệt (miễn phí)">Trình duyệt</button></div>
     <span class="text-slate-500 text-xs">Từ ${S.i+1}/${S.list.length}${avg!==null?` · TB: <b class="text-brand-600">${avg}</b>`:''}</span>
    </div>
   </div>
   ${mode==='none'?`<div class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200 space-y-2"><p><i class="fa-solid fa-triangle-exclamation mr-1"></i>Trình duyệt này không có nhận dạng giọng nói (thường gặp ở Firefox, Brave, Cốc Cốc). Hai cách khắc phục:</p><p>• Mở app bằng <b>Google Chrome</b> hoặc <b>Safari</b>, hoặc<br>• Thêm <b>Gemini API key</b> (miễn phí) để Gemini nghe bản ghi và chấm điểm — chạy trên mọi trình duyệt.</p><button type="button" class="btn-primary text-xs py-1.5" onclick="app.openSettings('ai')">Thêm Gemini key</button></div>`:''}
   ${mode==='sr'&&!this.gemKey()?`<p class="text-xs text-slate-500 text-center">Mẹo: thêm Gemini API key để được chấm <b>từng âm</b> chi tiết như ELSA và nghe lại giọng mình.</p>`:''}
   <div class="card p-5 sm:p-7 text-center space-y-4">
    <div class="flex justify-center gap-2">${c.pos?`<span class="chip ${posColor(c.pos)}">${esc(c.pos)}</span>`:''}${c.pron.best?`<span class="chip bg-slate-500/10 text-slate-500">Điểm cao nhất: ${c.pron.best}</span>`:''}${scope==='sentence'?'<span class="chip bg-brand-500/10 text-brand-700 dark:text-brand-300">Shadowing câu mẫu</span>':''}</div>
    ${scope==='sentence'
     ?`<p class="font-serif text-xl sm:text-2xl leading-relaxed">${highlightTerm(c.note,c.term)}</p>
       <div class="flex flex-wrap justify-center gap-2">
        <button type="button" class="btn-soft text-xs py-1.5" data-act="tts" data-text="${esc(c.note)}" data-acc="${esc(this.accent)}"><i class="fa-solid fa-volume-high"></i>Nghe cả câu (${this.accent.toUpperCase()})</button>
        <button type="button" class="btn-soft text-xs py-1.5" data-act="tts" data-text="${esc(c.note)}" data-acc="${esc(this.accent)}" data-rate="0.68">${ico('slow','w-4 h-4')}Nghe chậm (0.68x)</button>
       </div>
       ${sTips.length?`<ul class="text-left text-xs text-slate-600 dark:text-slate-300 rounded-xl bg-slate-50 dark:bg-white/5 p-3 space-y-1">${sTips.map(t=>`<li class="flex gap-1.5"><span class="text-brand-600">•</span><span>${esc(t)}</span></li>`).join('')}</ul>`:''}`
     :`<h2 class="text-4xl sm:text-5xl font-extrabold tracking-tight break-words">${esc(c.term)}</h2>
       ${sylHtml}${this.ipaRowHtml(c)}`}
    <p class="text-sm text-slate-500">${esc(plainDef(c.definition))}</p>
    ${scope==='word'?this.variantsHtml(c):''}
    <div class="pt-2 flex flex-col items-center gap-2"><button type="button" id="spk-mic" aria-label="${R.active?'Dừng ghi âm':'Bắt đầu ghi âm phát âm'}" ${mode==='none'||R.phase==='analyse'?'disabled':''} onclick="app.toggleRecord()" class="mic-btn ${R.active?'recording':''} disabled:opacity-40">${R.active&&R.phase!=='analyse'?ico('stop','w-9 h-9'):R.phase==='analyse'?'<i class="fa-solid fa-spinner fa-spin"></i>':ico('speak','w-10 h-10')}</button><p id="spk-status" class="text-sm text-slate-500">${status}</p>${R.active&&R.mode==='ai'&&R.phase!=='analyse'?`<div class="w-40 h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden"><div id="spk-level" class="h-full bg-rose-500 transition-all" style="width:0%"></div></div>`:''}</div>
    <div id="spk-result">${S.result?this.speakResultHtml(c,S.result):''}</div>
   </div>
   <div class="flex justify-between gap-2"><button type="button" class="btn-soft" onclick="app.moveSpeak(-1)"><i class="fa-solid fa-chevron-left"></i>Trước</button><button type="button" class="btn-primary" onclick="app.moveSpeak(1)">Từ tiếp<i class="fa-solid fa-chevron-right"></i></button></div>
   ${this.task2BoxHtml(c)}
   <details class="card p-4 text-sm"><summary class="cursor-pointer font-semibold"><i class="fa-solid fa-circle-info text-brand-500 mr-1"></i>Chấm điểm thế nào? · Không nhận được giọng?</summary><div class="mt-2 space-y-1.5 text-slate-500">
    <p><b>Gemini AI:</b> app ghi âm giọng bạn rồi gửi cho Gemini so với phiên âm chuẩn; chấm điểm, chỉ ra âm nào đúng/sai và mẹo sửa (cần Gemini key, có gói miễn phí).</p>
    <p><b>Trình duyệt:</b> dùng nhận dạng giọng nói có sẵn (Chrome, Edge, Safari). Điểm dựa trên việc máy có nhận ra đúng từ/câu không.</p>
    <p><b>Nếu không nhận giọng:</b> (1) mở app qua link <b>https</b> (GitHub Pages), không mở file trực tiếp; (2) bấm biểu tượng ổ khóa cạnh thanh địa chỉ → cho phép <b>Micro</b>; (3) đóng các app khác đang dùng micro (Zoom, Meet…); (4) dùng Chrome/Edge; (5) hoặc chuyển sang chế độ <b>Gemini AI</b>.</p></div></details>
  </div>`;
  this.prefetch(c);
 },
 toggleRecord(){
  const R=this.rec||{};if(R.active){if(R.phase==='analyse')return;this.finishRec();return;}
  const c=this.spk.list[this.spk.i];this.spk.result=null;const mode=this.pronMode();
  if(mode==='sr')return this.startSR(c);if(mode==='ai')return this.startAIRec(c);
 },
 startSR(c){
  const SRC=window.SpeechRecognition||window.webkitSpeechRecognition;let r;try{r=new SRC();}catch(e){this.spk.result={error:'Không khởi tạo được nhận dạng giọng nói.'};return this.renderSpeak();}
  const R={active:true,mode:'sr',alts:null,interim:null,err:null,gen:Date.now()};this.rec=R;R.sr=r;
  r.lang=this.accent==='us'?'en-US':'en-GB';r.maxAlternatives=5;r.interimResults=true;r.continuous=false;
  r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){const res=e.results[i];const alts=Array.from(res).map(a=>({t:a.transcript,c:a.confidence}));if(res.isFinal)R.alts=alts;else R.interim=alts;}if(R.alts){try{r.stop();}catch(x){}}};
  r.onspeechend=()=>{try{r.stop();}catch(x){}};
  r.onerror=e=>{const insecure=!window.isSecureContext;R.err={'no-speech':'Không nghe thấy giọng nói. Hãy đọc to hơn, gần micro hơn (nói ngay sau khi bấm).','not-allowed':location.protocol==='file:'?'Trình duyệt chặn micro khi mở file trực tiếp trên máy — hãy mở app qua link GitHub Pages (https).':insecure?'Trang chưa an toàn (không phải https) nên trình duyệt chặn micro — hãy mở qua link GitHub Pages.':'Micro đang bị chặn: bấm biểu tượng ổ khóa cạnh thanh địa chỉ → Micro → Cho phép, rồi tải lại trang.','service-not-allowed':'Trình duyệt chặn dịch vụ nhận dạng giọng nói — hãy dùng Chrome hoặc chuyển sang chế độ Gemini AI.','network':'Trình duyệt không kết nối được dịch vụ nhận dạng giọng nói (thường gặp ở Brave, Cốc Cốc, Opera hoặc khi mạng chặn Google). Hãy dùng Chrome/Edge, hoặc chuyển sang chế độ Gemini AI.','audio-capture':'Không tìm thấy micro, hoặc micro đang bị ứng dụng khác dùng (Zoom, Meet…).','language-not-supported':'Thiết bị không hỗ trợ nhận dạng giọng này — thử chuyển sang Giọng US.','aborted':''}[e.error];if(R.err===undefined)R.err='Lỗi nhận dạng: '+e.error;};
  r.onend=()=>{if(this.rec!==R||R.cancelled)return;clearTimeout(R.timer);R.active=false;const alts=R.alts||R.interim;
   if(alts&&alts.length&&alts.some(a=>a.t&&a.t.trim()))this.finishSpeak(c,alts.map(a=>({t:a.t,c:a.c||0.6})));
   else{this.spk.result=R.err===''?null:{error:R.err||'Chưa nghe rõ — hãy bấm micro và đọc ngay, to và rõ.'};this.renderSpeak();}};
  try{r.start();}catch(e){R.active=false;this.spk.result={error:'Không khởi động được nhận dạng giọng nói — thử tải lại trang.'};return this.renderSpeak();}
  R.timer=setTimeout(()=>{try{r.stop();}catch(x){}},8000);
  this.renderSpeak();
 },
 async startAIRec(c){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){this.spk.result={error:'Trình duyệt này không hỗ trợ ghi âm.'};return this.renderSpeak();}
  if(!window.isSecureContext&&location.protocol!=='file:'){this.spk.result={error:'Trang chưa an toàn (không phải https) nên không ghi âm được — hãy mở qua link GitHub Pages.'};return this.renderSpeak();}
  const R={active:true,mode:'ai',phase:'rec',chunks:[],gen:Date.now()};this.rec=R;this.renderSpeak();
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}
  catch(e){R.active=false;this.spk.result={error:e&&e.name==='NotAllowedError'?'Micro đang bị chặn: bấm biểu tượng ổ khóa cạnh thanh địa chỉ → Micro → Cho phép, rồi thử lại.':e&&e.name==='NotFoundError'?'Không tìm thấy micro trên thiết bị.':e&&e.name==='NotReadableError'?'Micro đang bị ứng dụng khác dùng (Zoom, Meet…) — hãy đóng ứng dụng đó.':'Không mở được micro: '+(e&&e.message||e)};return this.renderSpeak();}
  if(this.rec!==R||!R.active||R.cancelled){stream.getTracks().forEach(t=>t.stop());return;}
  R.stream=stream;let mime='';['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'].some(m=>{if(MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m)){mime=m;return true;}return false;});
  const mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);R.mr=mr;mr.ondataavailable=e=>{if(e.data&&e.data.size)R.chunks.push(e.data);};
  mr.onstop=()=>{stream.getTracks().forEach(t=>t.stop());try{R.ac&&R.ac.close();}catch(e){}if(this.rec===R&&!R.cancelled)this.analyseAI(c,R);};
  mr.start(100);
  try{const AC=window.AudioContext||window.webkitAudioContext;const ac=new AC();R.ac=ac;const an=ac.createAnalyser();an.fftSize=1024;ac.createMediaStreamSource(stream).connect(an);const data=new Float32Array(an.fftSize);const t0=Date.now();let spoke=false,lastLoud=0;
   R.vad=setInterval(()=>{an.getFloatTimeDomainData(data);let s=0;for(let i=0;i<data.length;i++)s+=data[i]*data[i];const rms=Math.sqrt(s/data.length);const lv=$('spk-level');if(lv)lv.style.width=Math.min(100,rms*600)+'%';
    const now=Date.now();if(rms>0.035){spoke=true;lastLoud=now;}
    if((spoke&&now-lastLoud>900&&now-t0>700)||now-t0>6000||(!spoke&&now-t0>4500))this.finishRec();},60);}catch(e){R.timer=setTimeout(()=>this.finishRec(),3500);}
 },
 finishRec(){
  const R=this.rec;if(!R||!R.active)return;clearTimeout(R.timer);clearInterval(R.vad);
  if(R.mode==='sr'){try{R.sr&&R.sr.stop();}catch(e){}return;}
  if(R.mode==='ai'&&R.phase==='rec'){R.phase='analyse';try{if(R.mr&&R.mr.state==='recording')R.mr.stop();else{R.stream&&R.stream.getTracks().forEach(t=>t.stop());R.active=false;R.phase='';}}catch(e){R.active=false;R.phase='';}if(this.view==='study'&&this.mode==='speak')this.renderSpeak();}
 },
 stopRecording(){ /* hủy (khi đổi chế độ / chuyển từ) */
  const R=this.rec;if(!R||!R.active)return;clearTimeout(R.timer);clearInterval(R.vad);R.cancelled=true;R.active=false;R.phase='';
  try{R.sr&&R.sr.abort();}catch(e){}
  try{if(R.mr&&R.mr.state==='recording')R.mr.stop();}catch(e){}try{R.stream&&R.stream.getTracks().forEach(t=>t.stop());}catch(e){}
 },
 async analyseAI(c,R){
  try{
   const raw=new Blob(R.chunks,{type:(R.mr&&R.mr.mimeType)||'audio/webm'});R.url=URL.createObjectURL(raw);this.setLastRec(R.url);
   const wav=await blobToWav16k(raw);if(wav.seconds<0.25||wav.peak<0.01)throw Object.assign(new Error('Không nghe thấy giọng nói trong bản ghi — hãy đọc to hơn, gần micro hơn.'),{user:true});
   const isSent=this.speakScope==='sentence'&&!!c.note;
   const targetText=isSent?c.note:c.term;
   const ipa=(this.accent==='us'?c.ipaUS:c.ipaUK)||c.ipaUK||'';
   const prompt=isSent
    ?`Target sentence (shadowing): "${targetText}". Key word: "${c.term}" (${ipa||'(standard)'}). Expected accent: ${this.accent==='us'?'American':'British'}.
The audio is a Vietnamese learner shadowing the target sentence. Assess pronunciation, stress, linking and clarity.
Return JSON only with this shape:
{"heard":"what you actually heard","is_target":true,"score":0,"stress_ok":true,"sounds":[{"ipa":"key word or phoneme","status":"good|ok|bad","tip_vi":"short Vietnamese tip, empty if good"}],"summary_vi":"1-2 câu nhận xét bằng tiếng Việt về nhịp điệu, trọng âm, nối âm","top_tip_vi":"mẹo cải thiện quan trọng nhất bằng tiếng Việt"}`
    :`Target: "${c.term}". Expected ${this.accent==='us'?'American':'British'} pronunciation: ${ipa||'(standard)'}.
The audio is a Vietnamese learner trying to say ONLY the target word/phrase. Assess their pronunciation of it.
Return JSON only with this shape:
{"heard":"what you actually heard, as IPA between slashes","is_target":true,"score":0,"stress_ok":true,"sounds":[{"ipa":"a phoneme or syllable from the expected IPA, in order","status":"good|ok|bad","tip_vi":"short Vietnamese tip, empty if good"}],"summary_vi":"1-2 câu nhận xét bằng tiếng Việt","top_tip_vi":"mẹo quan trọng nhất bằng tiếng Việt"}
Scoring: 90-100 near-native; 75-89 clear with minor issues; 50-74 understandable but with clear errors (e.g. missing final consonant, wrong vowel, wrong stress); 25-49 hard to recognise; 0-24 silence or a different word. Be strict about final consonants, vowel length and word stress, which Vietnamese speakers often miss.`;
   const r=await this.geminiCall({contents:[{role:'user',parts:[{text:prompt},{inlineData:{mimeType:'audio/wav',data:await blobToB64(wav.blob)}}]}],json:true,temperature:0.1});
   if(R.cancelled||this.rec!==R)return;
   let d;try{d=JSON.parse((r.text||'').replace(/^```json|```$/g,'').trim());}catch(e){const m=(r.text||'').match(/\{[\s\S]*\}/);d=m?JSON.parse(m[0]):null;}
   if(!d||typeof d.score!=='number')throw new Error('Gemini trả kết quả không đúng định dạng — thử lại.');
   d.score=Math.max(0,Math.min(100,Math.round(d.score)));const res={ai:true,score:d.score,heard:d.heard||'',data:d,url:R.url,scope:isSent?'sentence':'word'};
   R.active=false;R.phase='';this.spk.result=res;this.spk.session.push(res.score);
   c.pron.tries++;c.pron.t=Date.now();c.pron.last=res.score;c.pron.best=Math.max(c.pron.best||0,res.score);
   if(!isSent)this.recordWeakPhonemes(c,res);
   if(this.trackLessonStep&&this.currentSetId&&this.currentSetId.startsWith('preset-buoi-'))this.trackLessonStep('spk');
   const dd=this.today();dd.pron=(dd.pron||0)+1;dd.pronSum=(dd.pronSum||0)+res.score;this.save();
   this.playSound(res.score>=75?'correct':'wrong');
  }catch(e){if(R.cancelled||this.rec!==R)return;R.active=false;R.phase='';this.spk.result={error:e.message,url:R.url};}
  if(this.view==='study'&&this.mode==='speak')this.renderSpeak();
 },
 speakResultHtml(c,r){
  if(r.error)return`<div class="rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 p-3 text-sm space-y-2"><p>${esc(r.error)}</p>${r.url?`<button class="btn-soft text-xs" onclick="app.playMine()">${ico('user','w-4 h-4')}Nghe lại bản ghi</button>`:''}</div>`;
  if(!r.ai)return BASE_SPEAK_RESULT.call(this,c,r);
  const d=r.data||{};const tier=r.score>=90?['Xuất sắc','#10b981']:r.score>=75?['Tốt','#0ea5e9']:r.score>=50?['Khá','#f59e0b']:['Cần luyện thêm','#f43f5e'];
  const C=2*Math.PI*42,len=r.score/100*C;const col={good:'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400',ok:'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400',bad:'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400'};
  const sounds=(d.sounds||[]).filter(s=>s&&s.ipa);const tips=sounds.filter(s=>s.status!=='good'&&s.tip_vi);
  return`<div class="space-y-4 pt-2 border-t border-slate-100 dark:border-ink-line">
   <div class="flex items-center justify-center gap-5"><svg viewBox="0 0 100 100" class="w-24 h-24 -rotate-90"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" class="text-slate-100 dark:text-white/10" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="${tier[1]}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${len} ${C}"/><text x="50" y="50" transform="rotate(90 50 50)" text-anchor="middle" dominant-baseline="central" font-size="26" font-weight="800" fill="${tier[1]}">${r.score}</text></svg>
    <div class="text-left"><p class="text-xl font-bold" style="color:${tier[1]}">${tier[0]}</p><p class="text-sm text-slate-500 max-w-[15rem]">${esc(d.summary_vi||'')}</p></div></div>
   ${d.heard?`<p class="text-sm text-slate-500">Gemini nghe được: <b class="ipa text-slate-800 dark:text-slate-100">${esc(d.heard)}</b>${d.stress_ok===false?' · <span class="text-rose-500 font-semibold">sai trọng âm</span>':''}</p>`:''}
   ${sounds.length?`<div class="flex flex-wrap justify-center gap-1.5">${sounds.map(s=>`<span class="ipa px-2.5 py-1 rounded-lg border text-base ${col[s.status]||col.ok}" title="${esc(s.tip_vi||'')}">${esc(s.ipa)}</span>`).join('')}</div><p class="text-[11px] text-slate-400">Xanh = đúng · Vàng = gần đúng · Đỏ = cần sửa</p>`:''}
   <div class="flex flex-wrap justify-center gap-2"><button class="btn-soft" onclick="app.playCardAudio(app.spk.list[app.spk.i])"><i class="fa-solid fa-volume-high"></i>Giọng chuẩn</button><button class="btn-soft" onclick="app.saySlow(app.spk.list[app.spk.i].id)">${ico('slow','w-5 h-5')}Chậm</button>${r.url?`<button class="btn-soft" onclick="app.playMine()">${ico('user','w-5 h-5')}Giọng bạn</button>`:''}<button class="btn-primary" onclick="app.toggleRecord()"><i class="fa-solid fa-microphone"></i>Thử lại</button></div>
   ${tips.length||d.top_tip_vi?`<ul class="text-left text-sm space-y-1.5 text-slate-600 dark:text-slate-300">${d.top_tip_vi?`<li class="flex gap-2">${ico('idea','w-4 h-4 mt-0.5')}<span><b>${esc(d.top_tip_vi)}</b></span></li>`:''}${tips.slice(0,4).map(s=>`<li class="flex gap-2">${ico('idea','w-4 h-4 mt-0.5')}<span><b class="ipa">${esc(s.ipa)}</b>: ${esc(s.tip_vi)}</span></li>`).join('')}</ul>`:''}
   <p class="text-[11px] text-slate-400">Chấm bởi Gemini AI từ bản ghi giọng của bạn.</p></div>`;
 },
 playMine(){const r=this.spk&&this.spk.result;const u=(r&&r.url)||this.lastRec;if(u){const a=new Audio(u);a.play().catch(()=>{});}},
 moveSpeak(d){this.stopRecording();const S=this.spk;S.i=(S.i+d+S.list.length)%S.list.length;S.result=null;this.renderSpeak();},

 /* ================= Trò chơi: vòng chơi có tổng kết ================= */
 initCloze(){
  const s=this.getCurrentSet();let mode=this.czMode;const cards=shuffle(s.cards);
  const pos=cards.map(c=>this.buildCloze(c,s.cards,'pos')).filter(Boolean);
  const ctx=cards.map(c=>this.buildCloze(c,s.cards,'context')).filter(Boolean);
  let list;
  if(mode==='pos'){
   if(!pos.length){mode='context';list=ctx;if(this.czExplicit&&ctx.length)this.toast('Bộ này chưa có dạng từ (word family) — chơi đục lỗ theo ngữ cảnh');}
   else{list=pos.slice(0,ROUND);if(list.length<ROUND){const used=new Set(list.map(q=>q.card.id));ctx.filter(q=>!used.has(q.card.id)).slice(0,ROUND-list.length).forEach(q=>{q.mixed=true;list.push(q);});list=shuffle(list);if(this.czExplicit&&pos.length<ROUND)this.toast(`Bộ này có ${pos.length} câu dạng từ — thêm câu ngữ cảnh cho đủ vòng`);}}
  }else list=ctx;
  this.czExplicit=false;
  this.cz={mode,list:list.slice(0,ROUND),pool:{pos,ctx},i:0,ok:0,bad:0,picked:null,wrong:[],done:false,round:1};this.renderCloze();
 },
 renderCloze(){
  const z=this.cz;
  if(z&&z.done){
   const n=z.list.length,pct=n?Math.round(z.ok/n*100):0;
   $('mode-body').innerHTML=`<div class="max-w-2xl mx-auto"><div class="card p-6 sm:p-8 text-center space-y-4">${ico(pct>=80?'trophy':pct>=50?'party':'brain','w-16 h-16 mx-auto')}<h2 class="text-2xl font-bold">Xong vòng ${z.round}: ${z.ok}/${n} câu đúng</h2><p class="text-slate-500">${pct>=80?'Rất tốt! Thử vòng mới với câu khác nhé.':pct>=50?'Khá ổn — ôn lại các câu sai bên dưới.':'Đừng nản — ôn lại câu sai rồi chơi tiếp.'}</p>
    ${z.wrong.length?`<div class="text-left space-y-2"><p class="text-xs font-semibold uppercase text-rose-500">Câu cần xem lại</p>${z.wrong.map(q=>`<div class="p-3 rounded-xl bg-rose-500/5 text-sm"><p>${esc(q.sentence).replace('_____',`<b class="text-emerald-600">${esc(q.answer)}</b>`)}</p><p class="text-xs text-slate-500 mt-0.5">${esc(q.hint)}</p></div>`).join('')}</div>`:''}
    <div class="flex flex-wrap gap-2 justify-center">${z.wrong.length?`<button class="btn-soft" onclick="app.retryClozeWrong()">${ico('repeat','w-5 h-5')}Làm lại câu sai</button>`:''}<button class="btn-primary" onclick="app.nextClozeRound()">${ico('play','w-5 h-5')}Vòng mới</button></div></div></div>`;
   return;
  }
  BASE_RENDER_CLOZE.call(this);
  const q=z&&z.list[z.i];if(q&&q.mixed){const b=document.querySelector('#mode-body .chip.bg-violet-500\\/15');if(b)b.textContent='Câu ngữ cảnh (bổ sung)';}
  const prog=document.querySelector('#mode-body .font-semibold.text-brand-600');if(prog&&z)prog.textContent=`Vòng ${z.round} · Câu ${z.i+1}/${z.list.length}`;
 },
 pickCloze(i){const z=this.cz;if(z.picked!==null)return;const q=z.list[z.i];z.picked=q.options[i];const ok=z.picked.toLowerCase()===q.answer.toLowerCase();if(ok)z.ok++;else{z.bad++;z.wrong.push(q);}this.grade(q.card,ok);this.playSound(ok?'correct':'wrong');if(ok)this.tts(q.answer);this.renderCloze();},
 nextCloze(){const z=this.cz;if(z.picked===null&&!z.done)return;if(z.i+1>=z.list.length){z.done=true;this.playSound('win');}else{z.i++;z.picked=null;}this.renderCloze();},
 nextClozeRound(){const z=this.cz;const src=z.mode==='pos'&&z.pool.pos.length?z.pool.pos:z.pool.ctx;const seen=new Set(z.list.map(q=>q.card.id));let next=shuffle(src.filter(q=>!seen.has(q.card.id)));if(next.length<Math.min(ROUND,src.length))next=next.concat(shuffle(src.filter(q=>seen.has(q.card.id)))).slice(0,ROUND);
  if(z.mode==='pos'&&next.length<ROUND){const used=new Set(next.map(q=>q.card.id));shuffle(z.pool.ctx).filter(q=>!used.has(q.card.id)).slice(0,ROUND-next.length).forEach(q=>next.push(Object.assign({},q,{mixed:true})));next=shuffle(next);}
  const s=this.getCurrentSet();next=next.map(q=>this.buildCloze(q.card,s.cards,q.mixed?'context':z.mode)||q).map((q,i)=>Object.assign(q,{mixed:next[i].mixed}));
  Object.assign(z,{list:next.slice(0,ROUND),i:0,ok:0,bad:0,picked:null,wrong:[],done:false,round:z.round+1});this.renderCloze();},
 retryClozeWrong(){const z=this.cz;const s=this.getCurrentSet();const list=shuffle(z.wrong).map(q=>Object.assign(this.buildCloze(q.card,s.cards,q.mixed?'context':z.mode)||q,{mixed:q.mixed}));Object.assign(z,{list,i:0,ok:0,bad:0,picked:null,wrong:[],done:false,round:z.round+1});this.renderCloze();},

 initScramble(){const s=this.getCurrentSet();let words=s.cards.filter(c=>!/\s/.test(c.term.trim())&&c.term.length>=3&&/^[a-z'-]+$/i.test(c.term.trim()));if(words.length<3)words=s.cards.filter(c=>/^[a-z' -]+$/i.test(c.term.trim())&&c.term.trim().split(/\s+/).length<=3&&c.term.replace(/\s/g,'').length<=16);if(!words.length){$('mode-body').innerHTML=`<div class="max-w-2xl mx-auto card p-8 text-center text-slate-500 space-y-3">${ico('scramble','w-12 h-12 mx-auto')}<p>Bộ này gồm công thức / câu dài nên không phù hợp trò <b>Xếp chữ</b>.</p><p>Hãy thử <b>Thẻ ghi nhớ</b>, <b>Đoán từ</b> hoặc <b>Ghép nhanh</b>.</p></div>`;this.sc=null;return;}this.sc={list:shuffle(words).slice(0,ROUND),all:words,i:0,ok:0,round:1,done:false};this.setupScramble();},
 nextSc(){const z=this.sc;if(z.i+1>=z.list.length){z.done=true;this.playSound('win');return this.renderScramble();}z.i++;this.setupScramble();},
 renderScramble(){
  const z=this.sc;if(!z.done){BASE_RENDER_SCRAMBLE.call(this);const el=document.querySelector('#mode-body .card .flex.justify-between span:last-child');if(el)el.textContent=`Vòng ${z.round} · ${z.i+1}/${z.list.length}`;return;}
  const n=z.list.length;$('mode-body').innerHTML=`<div class="max-w-2xl mx-auto"><div class="card p-6 sm:p-8 text-center space-y-4">${ico(z.ok>=n*0.8?'trophy':'party','w-16 h-16 mx-auto')}<h2 class="text-2xl font-bold">Xong vòng ${z.round}: ${z.ok}/${n} từ xếp đúng ngay lần đầu</h2><div class="flex flex-wrap justify-center gap-1.5">${z.list.map(c=>`<span class="chip bg-slate-500/10 text-slate-600 dark:text-slate-300 py-1">${esc(c.term)}</span>`).join('')}</div><button class="btn-primary" onclick="app.nextScRound()">${ico('play','w-5 h-5')}Vòng mới</button></div></div>`;
 },
 nextScRound(){const z=this.sc;const seen=new Set(z.list.map(c=>c.id));let next=shuffle(z.all.filter(c=>!seen.has(c.id)));if(next.length<Math.min(ROUND,z.all.length))next=next.concat(shuffle(z.all.filter(c=>seen.has(c.id))));Object.assign(z,{list:next.slice(0,ROUND),i:0,ok:0,round:z.round+1,done:false});this.setupScramble();},
 pickSc(id){const z=this.sc;const p=z.pool.find(x=>x.id===id);if(!p||p.used||z.state==='ok')return;p.used=true;z.picked.push(p);this.playSound('flip');
  if(z.picked.length===z.target.length){const ok=z.picked.map(x=>x.ch).join('')===z.target;z.state=ok?'ok':'bad';if(!z.graded){this.grade(z.list[z.i],ok);if(ok)z.ok++;z.graded=true;}this.playSound(ok?'correct':'wrong');if(ok)this.playCardAudio(z.list[z.i]);}
  this.renderScramble();}
});

/* =====================================================================
 * v8: Reading — đề kiểu IELTS (13 dạng câu), chế độ Thi thử / Luyện tập,
 *     tô sáng khi làm bài, điều hướng câu hỏi, cỡ chữ, chấm điểm + giải thích,
 *     dịch & nghe từng đoạn, tra nghĩa khi bôi đen (sau khi nộp),
 *     từ vựng không lặp giữa các đề, xuất bảng 2 cột (Word .docx / PDF),
 *     thêm vào thư mục / học phần chỉ định kèm IPA + âm thanh từ điển.
 * ===================================================================== */
const READ_STORE='linhlam_reading_v1';
const RD_TYPES={
 tf:{label:'True / False',fam:'tf'},
 tfng:{label:'True / False / Not Given',fam:'tf'},
 ynng:{label:'Yes / No / Not Given',fam:'tf'},
 mcq:{label:'Multiple choice',fam:'mcq'},
 multi:{label:'Choose TWO letters',fam:'mcq'},
 headings:{label:'Matching headings',fam:'match'},
 match_info:{label:'Matching information',fam:'match'},
 matching_features:{label:'Matching features',fam:'match'},
 sentence_endings:{label:'Matching sentence endings',fam:'match'},
 gap:{label:'Sentence completion',fam:'gap'},
 notes:{label:'Note completion',fam:'gap'},
 summary:{label:'Summary completion',fam:'gap'},
 short:{label:'Short-answer questions',fam:'gap'}
};
const RD_ANGLES_KEYS=['people','food','home','education','work','money','travel','health','tech','nature'];
const RD_TOPICS=TOPIC_META.filter(t=>RD_ANGLES_KEYS.includes(t.key));
const RD_TYPE_LABEL=Object.fromEntries(Object.entries(RD_TYPES).map(([k,v])=>[k,v.label]));
const RD_TYPE_VI={tf:'Đúng / Sai',tfng:'Đúng / Sai / Không có',ynng:'Có / Không / Không có (quan điểm tác giả)',mcq:'Trắc nghiệm 1 đáp án',multi:'Chọn 2 đáp án',headings:'Nối tiêu đề với đoạn',match_info:'Tìm đoạn chứa thông tin',matching_features:'Nối thông tin với người/nhóm',sentence_endings:'Nối nửa câu',gap:'Hoàn thành câu',notes:'Hoàn thành ghi chú',summary:'Hoàn thành đoạn tóm tắt',short:'Trả lời ngắn'};
const RD_SPEC={
 A1:{words:180,paras:'3-4',min:10,N:6,groups:2,limit:'ONE WORD ONLY',vocab:'10-12',pool:['tf','mcq','notes','sentence_endings','gap']},
 A2:{words:280,paras:'4',min:12,N:8,groups:2,limit:'ONE WORD ONLY',vocab:'12-15',pool:['tfng','mcq','gap','notes','sentence_endings','multi','matching_features']},
 B1:{words:420,paras:'5-6',min:15,N:10,groups:3,limit:'NO MORE THAN TWO WORDS',vocab:'15-18',pool:['tfng','mcq','gap','notes','summary','matching_features','sentence_endings','multi','short','match_info']},
 B2:{words:600,paras:'6',min:18,N:12,groups:3,limit:'NO MORE THAN TWO WORDS',vocab:'16-20',pool:['headings','tfng','ynng','mcq','multi','gap','notes','summary','matching_features','sentence_endings','match_info','short']},
 C1:{words:780,paras:'7',min:20,N:13,groups:3,limit:'NO MORE THAN TWO WORDS',vocab:'18-24',pool:['headings','tfng','ynng','mcq','multi','gap','notes','summary','matching_features','sentence_endings','match_info','short']},
 C2:{words:900,paras:'7',min:20,N:14,groups:3,limit:'NO MORE THAN THREE WORDS',vocab:'20-25',pool:['headings','ynng','tfng','mcq','multi','summary','notes','matching_features','sentence_endings','match_info','short','gap']}
};
const RD_ANGLES={
 people:['how friendships change in adulthood','the science of happiness','body language across cultures','generations living together','why people volunteer','introverts and extroverts','how first impressions are formed','the psychology of kindness','family traditions around the world','loneliness in modern cities'],
 food:['street food culture','the future of plant-based food','food waste in cities','the history of a famous spice','slow food movements','why we crave sugar','school lunches around the world','the coffee trade','fermented foods','eating habits and climate'],
 home:['tiny houses','smart homes','living alone in big cities','the history of the kitchen','shared housing for young people','decluttering and minimalism','noise between neighbours','houses built with recycled materials','the rise of home offices','floating homes'],
 education:['learning a second language as an adult','online versus classroom learning','the role of homework','gap years','how memory works when we study','learning through play','studying abroad','exams and stress','the history of libraries','teaching critical thinking'],
 work:['remote work','the four-day working week','careers that did not exist 20 years ago','job interviews','burnout and rest','robots in factories','the gig economy','working in a family business','office design and productivity','retirement around the world'],
 money:['the rise of cashless payment','international trade and tariffs','why prices go up','small businesses online','consumer habits of young people','the history of money','saving habits','second-hand shopping','advertising and children','fair trade products'],
 travel:['overtourism','high-speed trains','travelling on a budget','the history of maps','sustainable tourism','travelling alone','airports of the future','cycling cities','cultural mistakes tourists make','the return of night trains'],
 health:['sleep and health','the benefits of walking','sports science','mental health at school','how vaccines were developed','the placebo effect','screen time and eyesight','laughter and health','marathon running','healthy ageing'],
 tech:['artificial intelligence in daily life','social media and teenagers','the history of the smartphone','online privacy','video games and learning','self-driving cars','fake news online','3D printing','digital detox','robots in hospitals'],
 nature:['urban gardens','plastic in the ocean','protecting endangered animals','renewable energy','why bees matter','the life of coral reefs','rewilding projects','light pollution','glaciers and climate','city parks and wildlife']
};
const ROMAN=['i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii'];
const LETTERS='ABCDEFGHIJKL';
const rdLoad=()=>{try{const o=JSON.parse(localStorage.getItem(READ_STORE)||'null');return o&&typeof o==='object'?Object.assign({cur:null,tests:[]},o):{cur:null,tests:[]};}catch(e){return{cur:null,tests:[]};}};
const rdSave=o=>{try{localStorage.setItem(READ_STORE,JSON.stringify(o));}catch(e){try{o.tests=(o.tests||[]).slice(0,3);localStorage.setItem(READ_STORE,JSON.stringify(o));}catch(x){}}};
const fmtTime=s=>{s=Math.max(0,Math.round(s));return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
const qSpan=q=>q.span||1;
const RD_LETTER_TYPES=['mcq','match_info','matching_features','sentence_endings'];

const RD_SAMPLE={id:'sample-b1',level:'B1',topicKey:'nature',topicTitle:'Môi trường & Thiên nhiên',title:'The Rise of Urban Gardens',minutes:15,source:'sample',
 paragraphs:[
 {label:'A',text:'In many cities around the world, people are turning empty spaces into gardens. Rooftops, old car parks and the small areas between buildings are being filled with vegetables, herbs and flowers. These urban gardens are not a new idea, but their popularity has grown quickly over the past twenty years.'},
 {label:'B',text:'One reason for this growth is the rising cost of food. Families who grow their own tomatoes, beans and lettuce can save a surprising amount of money during the summer months. In addition, many people want to know exactly where their food comes from and whether chemicals have been used on it.'},
 {label:'C',text:'Urban gardens also bring benefits to the environment. Plants absorb carbon dioxide and help to reduce air pollution, while green roofs keep buildings cooler in hot weather. As a result, less energy is needed for air conditioning. Gardens also provide a home for bees and other insects, which are important for the growth of fruit and vegetables.'},
 {label:'D',text:'However, the benefits are not only physical. Researchers in Britain found that people who spend time gardening each week feel less stressed and are more satisfied with their lives. Community gardens, where neighbours share the work, can also reduce loneliness, especially among elderly people who live alone.'},
 {label:'E',text:'Of course, gardening in a city is not always easy. Space is limited, and the soil in some areas may contain harmful substances from old factories. For this reason, many gardeners use raised beds filled with clean soil, or grow plants in containers. Water can also be a problem, so some groups collect rainwater in large tanks.'},
 {label:'F',text:'Local governments have started to support the trend. In some cities, residents can rent a small piece of public land for a low fee, and schools are encouraged to create gardens where children learn how food is produced. Experts believe that, with the right support, urban gardens could supply a significant part of the fresh vegetables that city residents eat.'}],
 groups:[
 {type:'tfng',instructions:'Do the following statements agree with the information given in the passage? Write TRUE, FALSE or NOT GIVEN.',questions:[
  {q:'Urban gardens are a completely new idea.',answer:'FALSE',explain:'Đoạn A nói “These urban gardens are not a new idea” → trái với câu hỏi.',evidence:'These urban gardens are not a new idea'},
  {q:'Growing vegetables at home can help families save money.',answer:'TRUE',explain:'Đoạn B: các gia đình tự trồng rau “can save a surprising amount of money”.',evidence:'can save a surprising amount of money'},
  {q:'Green roofs make buildings warmer in summer.',answer:'FALSE',explain:'Đoạn C: mái xanh “keep buildings cooler in hot weather” – mát hơn chứ không ấm hơn.',evidence:'green roofs keep buildings cooler in hot weather'},
  {q:'Most urban gardeners are elderly people.',answer:'NOT GIVEN',explain:'Bài chỉ nói vườn cộng đồng giúp người già bớt cô đơn, không nói phần lớn người làm vườn là người già.',evidence:''}]},
 {type:'mcq',instructions:'Choose the correct letter, A, B, C or D.',questions:[
  {q:'According to paragraph C, why are bees important?',options:['They produce honey for city residents.','They help fruit and vegetables to grow.','They reduce air pollution.','They keep buildings cool.'],answer:'B',explain:'Đoạn C: ong và côn trùng “are important for the growth of fruit and vegetables”.',evidence:'which are important for the growth of fruit and vegetables'},
  {q:'What did researchers in Britain discover?',options:['Gardening can reduce stress.','Gardeners earn more money.','Elderly people dislike gardening.','Community gardens are expensive.'],answer:'A',explain:'Đoạn D: người làm vườn hằng tuần “feel less stressed”.',evidence:'feel less stressed and are more satisfied with their lives'},
  {q:'Why do many gardeners use raised beds?',options:['To save water.','Because the soil may be harmful.','To grow more flowers.','Because they are cheaper.'],answer:'B',explain:'Đoạn E: đất có thể chứa chất độc hại nên “For this reason” họ dùng luống nâng.',evidence:'the soil in some areas may contain harmful substances'}]},
 {type:'gap',limit:'NO MORE THAN TWO WORDS',instructions:'Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.',questions:[
  {q:'Some groups store rainwater in large ______.',answer:'tanks',explain:'Đoạn E: “collect rainwater in large tanks”.',evidence:'collect rainwater in large tanks'},
  {q:'In some cities, residents can rent public land for a low ______.',answer:'fee',explain:'Đoạn F: “rent a small piece of public land for a low fee”.',evidence:'for a low fee'},
  {q:'Schools are encouraged to create gardens where children learn how ______ is produced.',answer:'food',explain:'Đoạn F: “children learn how food is produced”.',evidence:'children learn how food is produced'}]}],
 vocab:[
  {term:'rooftop',pos:'n',vi:'sân thượng, mái nhà',en:'the outside surface of the roof of a building',example:'Rooftops, old car parks and the small areas between buildings are being filled with vegetables, herbs and flowers.',cefr:'B1'},
  {term:'popularity',pos:'n',vi:'sự phổ biến, được ưa chuộng',en:'the state of being liked by many people',example:'Their popularity has grown quickly over the past twenty years.',cefr:'B1'},
  {term:'chemical',pos:'n',vi:'hóa chất',en:'a substance made by a chemical process',example:'Many people want to know whether chemicals have been used on it.',cefr:'B1'},
  {term:'absorb',pos:'v',vi:'hấp thụ',en:'to take in a liquid, gas or other substance',example:'Plants absorb carbon dioxide and help to reduce air pollution.',cefr:'B2'},
  {term:'pollution',pos:'n',vi:'sự ô nhiễm',en:'damage caused to water, air, etc. by harmful substances',example:'Plants absorb carbon dioxide and help to reduce air pollution.',cefr:'B1'},
  {term:'insect',pos:'n',vi:'côn trùng',en:'a very small animal with six legs',example:'Gardens also provide a home for bees and other insects.',cefr:'A2'},
  {term:'stressed',pos:'adj',vi:'căng thẳng',en:'too anxious and tired to relax',example:'People who spend time gardening each week feel less stressed.',cefr:'B1'},
  {term:'loneliness',pos:'n',vi:'sự cô đơn',en:'the state of being unhappy because you are alone',example:'Community gardens can also reduce loneliness.',cefr:'B2'},
  {term:'elderly',pos:'adj',vi:'cao tuổi',en:'used as a polite word for old',example:'especially among elderly people who live alone',cefr:'B1'},
  {term:'limited',pos:'adj',vi:'hạn chế, có hạn',en:'not very great in amount',example:'Space is limited.',cefr:'B1'},
  {term:'harmful',pos:'adj',vi:'có hại',en:'causing harm',example:'The soil in some areas may contain harmful substances from old factories.',cefr:'B1'},
  {term:'container',pos:'n',vi:'thùng chứa, chậu',en:'an object for holding things in',example:'Many gardeners grow plants in containers.',cefr:'B1'},
  {term:'resident',pos:'n',vi:'cư dân',en:'a person who lives in a particular place',example:'Residents can rent a small piece of public land for a low fee.',cefr:'B1'},
  {term:'encourage',pos:'v',vi:'khuyến khích',en:'to persuade somebody to do something',example:'Schools are encouraged to create gardens.',cefr:'B1'},
  {term:'significant',pos:'adj',vi:'đáng kể',en:'large or important enough to have an effect',example:'Urban gardens could supply a significant part of the fresh vegetables that city residents eat.',cefr:'B2'}]};



/* ---------- File .docx tối giản (bảng 2 cột) ---------- */
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRC_T[(c^u8[i])&0xFF]^(c>>>8);return(c^0xFFFFFFFF)>>>0;}
function zipStore(files){
 const enc=typeof TextEncoder!=='undefined'?new TextEncoder():{encode:t=>{const b=unescape(encodeURIComponent(t));const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}};const parts=[],central=[];let off=0;
 files.forEach(f=>{const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data;const crc=crc32(data);
  const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,0,true);lh.setUint16(12,0x21,true);lh.setUint32(14,crc,true);lh.setUint32(18,data.length,true);lh.setUint32(22,data.length,true);lh.setUint16(26,name.length,true);lh.setUint16(28,0,true);
  parts.push(new Uint8Array(lh.buffer),name,data);
  const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,0,true);ch.setUint16(14,0x21,true);ch.setUint32(16,crc,true);ch.setUint32(20,data.length,true);ch.setUint32(24,data.length,true);ch.setUint16(28,name.length,true);ch.setUint16(30,0,true);ch.setUint16(32,0,true);ch.setUint16(34,0,true);ch.setUint16(36,0,true);ch.setUint32(38,0,true);ch.setUint32(42,off,true);
  central.push(new Uint8Array(ch.buffer),name);off+=30+name.length+data.length;});
 const csize=central.reduce((a,b)=>a+b.length,0);const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,csize,true);end.setUint32(16,off,true);
 return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
const xmlEsc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
function makeDocx({title,subtitle,head,rows,extra}){
 const run=(t,o={})=>`<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${o.b?'<w:b/>':''}${o.i?'<w:i/>':''}${o.color?`<w:color w:val="${o.color}"/>`:''}<w:sz w:val="${o.sz||22}"/></w:rPr><w:t xml:space="preserve">${xmlEsc(t)}</w:t></w:r>`;
 const para=(runs,o={})=>`<w:p><w:pPr>${o.after!=null?`<w:spacing w:after="${o.after}"/>`:''}</w:pPr>${runs}</w:p>`;
 const cell=(content,o={})=>`<w:tc><w:tcPr><w:tcW w:w="2500" w:type="pct"/>${o.fill?`<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>`:''}</w:tcPr>${content}</w:tc>`;
 const b='<w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/>';
 const tbl=`<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${b}</w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="4819"/><w:gridCol w:w="4819"/></w:tblGrid>
  <w:tr><w:trPr><w:tblHeader/></w:trPr>${head.map(h=>cell(para(run(h,{b:true})),{fill:'EEF2FF'})).join('')}</w:tr>
  ${rows.map(r=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(para(r[0].map(x=>run(x.t,x)).join('')))}${cell(para(r[1].map(x=>run(x.t,x)).join('')))}</w:tr>`).join('')}</w:tbl>`;
 const body=para(run(title,{b:true,sz:32}),{after:60})+(subtitle?para(run(subtitle,{color:'64748B',sz:19}),{after:200}):'')+tbl+(extra||[]).map(x=>x.h?para(run(x.h,{b:true,sz:26}),{after:80}):para(x.runs?x.runs.map(y=>run(y.t,y)).join(''):run(x.t,x),{after:100})).join('');
 const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 return zipStore([
  {name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'},
  {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'},
  {name:'word/document.xml',data:doc}]);
}
function twoColHtml({title,subtitle,head,rows,extraHtml}){
 const td='border:1px solid #ccc5b7;padding:7px 9px;vertical-align:top;font-size:11.5pt;width:50%';
 return`<div style="font-family:Arial,'Segoe UI',sans-serif;color:#1d1b17;line-height:1.45"><h1 style="font-size:18pt;margin:0 0 4px">${esc(title)}</h1>${subtitle?`<p style="color:#70695d;margin:0 0 12px;font-size:10pt">${esc(subtitle)}</p>`:''}
  <table style="border-collapse:collapse;width:100%"><thead><tr>${head.map(h=>`<th style="${td};background:#eef3f7;text-align:left">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr style="page-break-inside:avoid">${r.map(c=>`<td style="${td}">${c.map(x=>{let h=esc(x.t);if(x.b)h=`<b>${h}</b>`;if(x.i)h=`<i>${h}</i>`;if(x.color)h=`<span style="color:#${x.color}">${h}</span>`;return h;}).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table>${extraHtml||''}</div>`;
}
function downloadBlob(blob,fn){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}

const BASE_GO5=app.go;
Object.assign(app,{
 rd:null,
 go(view){if(view!=='reading'){this.rdStopTimer();this.rdHidePop();this.rdHideHl();try{speechSynthesis.cancel();}catch(e){}}BASE_GO5.call(this,view);},

 /* ================= Xuất bảng 2 cột (dùng chung) ================= */
 async exportTwoCol(kind,spec){
  const fn=safeName(spec.file||spec.title);
  if(kind==='docx'){downloadBlob(makeDocx(spec),fn+'.docx');return this.toast('Đã tải file Word (.docx) — có thể nhập lại vào app bằng “Nhập từ PDF/Word”','success');}
  const html=twoColHtml(spec);this.toast('Đang tạo PDF…');
  try{await this.loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js',()=>window.html2pdf);
   const box=document.createElement('div');box.style.cssText='position:fixed;left:-10000px;top:0;width:760px;background:#fff;padding:24px';box.innerHTML=html;document.body.appendChild(box);
   await window.html2pdf().set({margin:[10,10,12,10],filename:fn+'.pdf',image:{type:'jpeg',quality:0.95},html2canvas:{scale:2,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:'tr'}}).from(box).save();box.remove();this.toast('Đã tải file PDF','success');}
  catch(e){const w=window.open('','_blank');if(!w)return this.toast('Không tạo được PDF — hãy cho phép cửa sổ bật lên, hoặc tải bản Word','error');w.document.write(`<html><head><meta charset="utf-8"><title>${esc(fn)}</title></head><body style="margin:24px">${html}<script>setTimeout(()=>print(),400)<\/script></body></html>`);w.document.close();this.toast('Chọn “Lưu dưới dạng PDF” trong hộp thoại in');}
 },
 loadScript(url,ready){if(ready&&ready())return Promise.resolve();return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=url;sc.onload=()=>res();sc.onerror=()=>rej(new Error('load'));document.head.appendChild(sc);});},
 cardRow(term,pos,ipa,vi){return[[{t:term,b:true},...(pos?[{t:` (${pos})`,color:'4F46E5'}]:[]),...(ipa?[{t:`  ${ipa}`,color:'64748B'}]:[])],[{t:vi}]];},
 exportSet(kind,id){const s=this.sets.find(x=>x.id===id)||this.getCurrentSet();if(!s||!s.cards.length)return this.toast('Học phần chưa có từ','error');
  this.exportTwoCol(kind,{title:s.title,file:'LinhLam-'+s.title,subtitle:`${s.cards.length} từ${s.level?' · '+s.level:''}${s.folder?' · Thư mục: '+s.folder:''} · Linh&Lâm Vocab Studio · ${new Date().toLocaleDateString('vi-VN')}`,head:['Tiếng Anh','Tiếng Việt'],rows:s.cards.map(c=>this.cardRow(c.term,c.pos,(this.accent==='us'?c.ipaUS:c.ipaUK)||c.ipaUK,c.definition))});},

 /* ================= Gợi ý cấp độ ================= */
 readSuggest(){
  const stat={};LEVELS.forEach(L=>{const cards=this.sets.filter(s=>s.preset&&s.level===L).flatMap(s=>s.cards);const seen=cards.filter(c=>c.srs.seen);stat[L]={size:cards.length,seen:seen.length,known:seen.filter(c=>c.srs.box>=3).length,str:seen.length?Math.round(seen.reduce((a,c)=>a+strength(c),0)/seen.length*100):0};});
  let L=null,max=0;LEVELS.forEach(x=>{if(stat[x].seen>=max&&stat[x].seen>0){max=stat[x].seen;L=x;}});
  const why=[];
  if(!L){L=(this.data.prefs.plan&&this.data.prefs.plan.from)||'A2';why.push(this.data.prefs.plan?`theo trình độ hiện tại trong Kế hoạch (${L})`:'bạn chưa học bộ từ theo cấp độ nào — bắt đầu từ A2');}
  else{const s=stat[L];why.push(`bạn đã học ${s.seen} từ ${L} (độ chắc ${s.str}%)`);if(s.known>=s.size*0.5&&s.str>=60&&L!=='C2'){L=LEVELS[LEVELS.indexOf(L)+1];why.push(`đã thuộc phần lớn từ cấp này → nâng lên ${L}`);}}
  const hist=(this.data.prefs.readHist||[]).filter(h=>h.level===L).slice(0,2);
  if(hist.length===2){const avg=hist.reduce((a,h)=>a+h.ok/h.n,0)/2;if(avg>=0.8&&L!=='C2'){L=LEVELS[LEVELS.indexOf(L)+1];why.push(`2 bài gần nhất đạt ${Math.round(avg*100)}% → thử ${L}`);}else if(avg<0.4&&L!=='A1'){L=LEVELS[LEVELS.indexOf(L)-1];why.push(`2 bài gần nhất chỉ đạt ${Math.round(avg*100)}% → luyện ${L} trước`);}}
  return{level:L,why:why.join('; '),stat};
 },
 typeStats(){return this.data.prefs.readTypes||{};},
 weakTypes(){const s=this.typeStats();return Object.keys(s).filter(k=>s[k].n>=3&&s[k].ok/s[k].n<0.6).sort((a,b)=>s[a].ok/s[a].n-s[b].ok/s[b].n);},

 /* ================= Màn hình chính ================= */
 renderReading(){
  if(!this.rd){const st=rdLoad();this.rd={screen:'home',level:null,topics:[],types:[],short:false,mode:this.data.prefs.readMode||'exam'};if(st.cur&&st.cur.test&&!st.cur.done){Object.assign(this.rd,{screen:'test',test:st.cur.test,answers:st.cur.answers||{},hl:st.cur.hl||[],start:st.cur.start,limit:st.cur.limit,mode:st.cur.mode||'exam',tab:'passage'});}}
  const R=this.rd;if(!$('view-reading'))return;
  if(R.screen==='test')return this.renderReadTest();
  if(R.screen==='result')return this.renderReadResult();
  this.rdStopTimer();this.rdHideHl();
  const sg=this.readSuggest();if(!R.level)R.level=sg.level;const L=R.level,sp=RD_SPEC[L];const has=this.hasAI();
  const words=Math.round(sp.words*(R.short?0.6:1)),mins=Math.max(5,Math.round(sp.min*(R.short?0.6:1))),qn=R.short?Math.max(5,Math.round(sp.N*0.6)):sp.N;
  const hist=this.data.prefs.readHist||[];const saved=rdLoad().tests||[];const ts=this.typeStats();const weak=this.weakTypes();
  const allTypes=Object.keys(RD_TYPES);
  $('view-reading').innerHTML=`<div class="max-w-3xl mx-auto space-y-4">
   <div class="card p-5 sm:p-6 space-y-5">
    <div class="flex items-center gap-3">${ico('openbook','w-11 h-11')}<div><h2 class="text-xl font-bold">Luyện Reading</h2><p class="text-sm text-slate-500">Mỗi lần bấm “Bắt đầu” tạo một đề mới kiểu IELTS kèm bộ từ vựng riêng — từ đã gặp ở các đề gần đây sẽ được hạn chế lặp lại.</p></div></div>
    <div class="space-y-2"><p class="label">1. Cấp độ</p>
     <div class="grid grid-cols-6 gap-1.5">${LEVELS.map(x=>`<button type="button" data-act="rd-level" data-v="${esc(x)}" class="relative py-2.5 rounded-xl font-bold text-sm border-2 transition ${x===L?'border-brand-600 bg-brand-600 text-white':'border-slate-200 dark:border-ink-line hover:border-brand-400'}">${esc(x)}${x===sg.level?`<span class="absolute -top-2 -right-1 text-[10px] px-1 rounded bg-amber-400 text-slate-900">gợi ý</span>`:''}</button>`).join('')}</div>
     <p class="text-xs text-slate-500">${ico('idea','w-4 h-4 inline -mt-0.5')} Gợi ý <b>${esc(sg.level)}</b>: ${esc(sg.why)}.</p></div>
    <div class="space-y-2"><p class="label">2. Chủ đề <span class="normal-case font-normal">(chọn một hoặc nhiều — bỏ trống = ngẫu nhiên)</span></p>
     <div class="flex flex-wrap gap-1.5">${RD_TOPICS.map(t=>{const on=R.topics.includes(t.key);return`<button type="button" data-act="rd-toggle" data-key="topics" data-v="${esc(t.key)}" class="chip py-1.5 px-2.5 gap-1.5 border ${on?'bg-brand-600 text-white border-brand-600':'bg-white dark:bg-ink-card border-slate-200 dark:border-ink-line text-slate-600 dark:text-slate-300'}">${ico(t.key,'w-4 h-4')}${esc(t.title)}</button>`;}).join('')}</div></div>
    <div class="grid sm:grid-cols-2 gap-4">
     <div class="space-y-2"><p class="label">3. Chế độ</p><div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold"><button type="button" class="seg ${R.mode==='exam'?'on':''}" onclick="app.rdSetMode('exam')">Thi thử (bấm giờ)</button><button type="button" class="seg ${R.mode==='practice'?'on':''}" onclick="app.rdSetMode('practice')">Luyện tập (không giới hạn)</button></div></div>
     <div class="space-y-2"><p class="label">4. Độ dài</p><div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold"><button type="button" class="seg ${!R.short?'on':''}" onclick="app.rd.short=false;app.renderReading()">Chuẩn thi</button><button type="button" class="seg ${R.short?'on':''}" onclick="app.rd.short=true;app.renderReading()">Ngắn (luyện nhanh)</button></div></div>
    </div>
    <details class="rounded-xl bg-slate-50 dark:bg-white/5 p-3" ${R.types.length?'open':''}><summary class="cursor-pointer text-sm font-semibold">5. Dạng câu hỏi <span class="font-normal text-slate-500">— ${R.types.length?`đã chọn ${R.types.length} dạng`:'tự động (ưu tiên dạng bạn còn yếu & dạng lâu chưa gặp)'}</span></summary>
     <div class="mt-2 flex flex-wrap gap-1.5">${allTypes.map(k=>{const on=R.types.includes(k);const st=ts[k];const acc=st&&st.n?Math.round(st.ok/st.n*100):null;return`<button type="button" data-act="rd-toggle" data-key="types" data-v="${esc(k)}" title="${esc(RD_TYPE_VI[k])}" class="chip py-1.5 px-2.5 border text-xs ${on?'bg-brand-600 text-white border-brand-600':'bg-white dark:bg-ink-card border-slate-200 dark:border-ink-line text-slate-600 dark:text-slate-300'}">${esc(RD_TYPES[k].label)}${acc!==null?` <b class="${on?'':acc>=70?'text-emerald-600':acc>=50?'text-amber-600':'text-rose-500'}">${acc}%</b>`:''}</button>`;}).join('')}</div>
     <p class="text-[11px] text-slate-500 mt-2">Không chọn = app tự trộn các dạng phù hợp cấp ${esc(L)}.${R.types.length?' <button type="button" class="underline" onclick="app.rd.types=[];app.renderReading()">Bỏ chọn</button>':''}</p></details>
    <div class="grid grid-cols-3 gap-2 text-center">${[['~'+words,'từ trong bài'],[qn,'câu hỏi'],[R.mode==='exam'?mins+' phút':'∞','thời gian']].map(([a,b])=>`<div class="rounded-xl bg-slate-50 dark:bg-white/5 p-3"><p class="text-lg font-bold">${a}</p><p class="text-[11px] text-slate-500">${b}</p></div>`).join('')}</div>
    ${weak.length?`<p class="text-xs text-rose-600 dark:text-rose-400">${ico('warn','w-4 h-4 inline -mt-0.5')} Dạng bạn hay sai: <b>${weak.slice(0,3).map(k=>RD_TYPES[k].label).join(', ')}</b> — đề tự động sẽ ưu tiên luyện các dạng này.</p>`:''}
    ${has?`<button type="button" id="rd-start" class="btn-primary w-full py-3 text-base" onclick="app.startReading()">${ico('play','w-6 h-6')}Bắt đầu làm bài</button><p class="text-[11px] text-slate-400 text-center">Bài đọc do AI (${esc(this.aiLabel())}) biên soạn mới theo chuẩn CEFR & dạng đề IELTS.${this.aiProvider()==='bridge'?' App sẽ mở Gemini của bạn, bạn dán đề (JSON) về.':''} · <button type="button" class="underline" onclick="app.startSample()">Làm thử bài mẫu</button></p>`
     :`<div class="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200 space-y-2"><p>Để tạo đề mới ngẫu nhiên mỗi lần, cần thêm <b>Gemini API key</b> (miễn phí).</p><div class="flex flex-wrap gap-2"><button type="button" class="btn-primary text-xs py-1.5" onclick="app.openSettings('ai')">${ico('key','w-4 h-4')}Thêm key</button><button type="button" class="btn-soft text-xs py-1.5" onclick="app.startSample()">Làm thử bài mẫu (B1)</button></div></div>`}
   </div>
   ${hist.length?`<div class="card p-5 space-y-3"><div class="flex items-center justify-between"><h3 class="font-semibold flex items-center gap-2">${ico('stats','w-6 h-6')}Lịch sử làm bài</h3><span class="text-xs text-slate-500">${hist.length} bài · TB ${Math.round(hist.reduce((a,h)=>a+h.ok/h.n,0)/hist.length*100)}%</span></div>
    <div class="flex items-end gap-1 h-16">${hist.slice(0,20).reverse().map(h=>{const p=Math.round(h.ok/h.n*100);return`<div title="${esc(h.title)} · ${p}%" class="flex-1 rounded-t ${p>=80?'bg-emerald-500':p>=50?'bg-amber-400':'bg-rose-400'}" style="height:${Math.max(6,p)}%"></div>`;}).join('')}</div>
    <div class="divide-y divide-slate-100 dark:divide-ink-line">${hist.slice(0,12).map(h=>{const pct=Math.round(h.ok/h.n*100);const can=saved.some(t=>t.test&&t.test.id===h.id);return`<div class="py-2.5 flex items-center gap-3 text-sm"><span class="chip text-white ${LEVEL_COLOR[h.level]}">${esc(h.level)}</span><div class="flex-1 min-w-0"><p class="font-medium truncate">${esc(h.title)}</p><p class="text-xs text-slate-500">${new Date(h.t).toLocaleDateString('vi-VN')} · ${fmtTime(h.sec)} · ${esc(h.topic||'')}</p></div><b class="${pct>=80?'text-emerald-600':pct>=50?'text-amber-600':'text-rose-500'}">${h.ok}/${h.n}</b>${can?`<button type="button" class="btn-soft text-xs py-1" data-act="rd-review" data-id="${esc(h.id)}">Xem lại</button>`:''}</div>`;}).join('')}</div></div>`:''}
  </div>`;
 },
 rdToggle(key,k){const t=this.rd[key];const i=t.indexOf(k);i>=0?t.splice(i,1):t.push(k);this.renderReading();},
 rdSetMode(m){this.rd.mode=m;this.data.prefs.readMode=m;this.save();this.renderReading();},

 /* ================= Lập kế hoạch đề ================= */
 rdPlan(L,short){
  const sp=RD_SPEC[L];const N=short?Math.max(5,Math.round(sp.N*0.6)):sp.N;const G=short?2:sp.groups;
  const recent=(this.data.prefs.readHist||[]).slice(0,3).flatMap(h=>h.types||[]);const last=((this.data.prefs.readHist||[])[0]||{}).types||[];
  const weak=this.weakTypes();let pool=this.rd.types.length?[...this.rd.types]:[...sp.pool];
  const pick=[];const fams=new Set();
  while(pick.length<G&&pool.length){
   const cand=pool.filter(t=>!fams.has(RD_TYPES[t].fam)||pool.every(x=>fams.has(RD_TYPES[x].fam)));
   const w=cand.map(t=>(1+(weak.includes(t)?2.5:0)+(recent.includes(t)?0:1.5))*(last.includes(t)?0.35:1));
   let r=Math.random()*w.reduce((a,b)=>a+b,0),i=0;while(i<cand.length-1&&r>w[i]){r-=w[i];i++;}
   const t=cand[i];pick.push(t);fams.add(RD_TYPES[t].fam);pool=pool.filter(x=>x!==t);
  }
  pick.sort((a,b)=>(b==='headings')-(a==='headings')||(b==='match_info')-(a==='match_info'));
  const paras=parseInt(String(sp.paras).split('-').pop(),10);
  const sizes=pick.map(t=>t==='multi'?(L.startsWith('C')?3:2):t==='headings'?Math.min(5,(short?3:paras)-1):0);
  let rest=N-sizes.reduce((a,b)=>a+b,0);const free=sizes.map((s,i)=>s?-1:i).filter(i=>i>=0);
  if(!free.length){/* toàn nhóm cố định */}else{free.forEach((i,k)=>{const left=free.length-k;const v=k===free.length-1?rest:Math.max(2,Math.round(rest/left+(Math.random()*2-1)));sizes[i]=Math.max(2,v);rest-=sizes[i];});}
  return pick.map((t,i)=>[t,Math.max(1,sizes[i])]).filter(x=>x[1]>0);
 },

 /* ================= Tạo đề bằng AI ================= */
 async aiJSON(system,user,maxTokens=9000){
  let text;
  if(this.aiProvider()==='gemini'){const r=await this.geminiCall({system,contents:[{role:'user',parts:[{text:user}]}],json:true,temperature:0.95});text=r.text;}
  else{const content=await this.aiCall({system,messages:[{role:'user',content:user}],max_tokens:maxTokens});text=content.filter(b=>b.type==='text').map(b=>b.text).join('');}
  text=String(text||'').replace(/^\s*```(?:json)?/,'').replace(/```\s*$/,'').trim();
  try{return JSON.parse(text);}catch(e){const a=text.indexOf('{'),b=text.lastIndexOf('}');if(a>=0&&b>a){try{return JSON.parse(text.slice(a,b+1));}catch(x){}}}
  throw new Error('AI trả về đề không đúng định dạng — bấm “Thử tạo lại”.');
 },
 rdTypeSpec(t,k,L){const lim=t==='short'&&!L.startsWith('A')?'NO MORE THAN THREE WORDS':RD_SPEC[L].limit;return({
  tf:`${k} statements; answer TRUE or FALSE`,
  tfng:`${k} factual statements; answer TRUE, FALSE or NOT GIVEN (include at least one of each)`,
  ynng:`${k} statements about the WRITER'S views/claims; answer YES, NO or NOT GIVEN (include at least one of each)`,
  mcq:`${k} questions, each with exactly 4 "options"; answer is one letter A-D`,
  multi:`ONE question item asking "Which ${k===3?'THREE':'TWO'} ... ?" with exactly ${k===3?7:5} "options"; "answer" lists the ${k} correct letters separated by commas, e.g. "B, D"; set "span": ${k}`,
  headings:`${k} questions; group "headings" = ${k+2} or more headings (no numerals); each question "q" = "Paragraph X"; answer = roman numeral (i, ii, iii...) of the correct heading in the list`,
  match_info:`${k} questions "Which paragraph contains ...?" style statements; answer = paragraph letter; a letter may be used more than once`,
  matching_features:`${k} statements; group "list" = 3-5 people, organisations, places or dates mentioned in the passage (e.g. "Dr Anna Lee"); answer = letter of the list item (A, B, C...); some items may be used more than once`,
  sentence_endings:`${k} sentence beginnings as "q"; group "list" = ${k+2} possible endings; answer = letter of the correct ending`,
  gap:`${k} sentences with a gap "______"; answer copied word-for-word from the passage (${lim})`,
  notes:`${k} note lines with a gap "______" under a short "title" for the notes; answer copied from the passage (${lim})`,
  summary:`a summary paragraph in group "text" containing ${k} gaps written [1], [2] ... in order; EITHER give a word box in group "list" with ${k+3} single words/short phrases (answer = letter) OR no list and answers copied from the passage (${lim}); each question "q" may be empty`,
  short:`${k} questions answered with words copied from the passage (${lim})`})[t];},
 rdTargets(L,tk){
  const seen=new Set(this.data.prefs.readSeen||[]);
  const mk=s=>s.cards.filter(c=>!seen.has(c.term.toLowerCase())&&c.srs.box<5&&c.term.split(' ').length<=3);
  const main=this.sets.filter(s=>s.preset&&s.topic===tk&&s.level===L).flatMap(mk);
  const other=this.sets.filter(s=>s.preset&&s.topic!==tk&&s.level===L).flatMap(mk);
  const score=c=>(c.srs.seen&&c.srs.box<3?2:0)+(c.srs.seen?0:1)+Math.random()*2;
  const a=main.sort((x,y)=>score(y)-score(x)).slice(0,10),b=shuffle(other).slice(0,4);
  return[...a,...b].map(c=>c.term).filter((x,i,arr)=>arr.indexOf(x)===i);
 },
 async startReading(){
  const R=this.rd;if(R.busy)return;const L=R.level,sp=RD_SPEC[L];
  const tk=R.topics.length?R.topics[Math.floor(Math.random()*R.topics.length)]:RD_TOPICS[Math.floor(Math.random()*RD_TOPICS.length)].key;
  const tm=TOPIC_META.find(t=>t.key===tk);const hist=this.data.prefs.readHist||[];const usedAngles=new Set(hist.slice(0,30).map(h=>h.angle).filter(Boolean));
  const angles=RD_ANGLES[tk]||['an interesting aspect of this topic'];const fresh=angles.filter(a=>!usedAngles.has(a));const angle=shuffle(fresh.length?fresh:angles)[0];
  const target=this.rdTargets(L,tk);const avoid=(this.data.prefs.readSeen||[]).slice(0,90);const recentTitles=hist.slice(0,8).map(h=>h.title);
  const plan=this.rdPlan(L,R.short);const n=plan.reduce((a,p)=>a+p[1],0);const f=R.short?0.6:1;const words=Math.round(sp.words*f);const mins=Math.max(5,Math.round(sp.min*f));
  const sys=`You are an experienced writer of IELTS Academic and Cambridge English reading tests. You write ORIGINAL, factual-sounding passages (never copy existing copyrighted texts) whose vocabulary and grammar match the requested CEFR level exactly, and questions that are unambiguous and fully answerable from the passage. You reply with JSON only.`;
  const user=`Create one reading test.
LEVEL: CEFR ${L} (${({A1:'very short simple sentences, present tense, the most common 800 words',A2:'simple and compound sentences, common past/future forms, everyday vocabulary',B1:'clear connected text, some complex sentences, topic vocabulary',B2:'IELTS band 5.5–6.5 difficulty, varied complex sentences, some abstract ideas',C1:'IELTS band 7–8 difficulty, academic style, nuanced argument',C2:'IELTS band 8.5–9 difficulty, dense academic prose with subtle opinions'})[L]}).
TOPIC: ${tm.title} (topic key: ${tk}); angle: ${angle}. Random seed: ${Math.random().toString(36).slice(2,8)}.${recentTitles.length?`\nDo NOT reuse these recent titles/ideas: ${recentTitles.join(' | ')}.`:''}
LENGTH: about ${words} words, ${R.short?'3-4':sp.paras} paragraphs labelled A, B, C...
TARGET WORDS: use naturally at least ${Math.min(8,target.length)} of these words (any grammatical form): ${target.join(', ')||'(free choice)'}.
QUESTION GROUPS (exactly ${n} marks in total), in this order:
${plan.map(([t,k],i)=>`${i+1}. type "${t}": ${this.rdTypeSpec(t,k,L)}`).join('\n')}
Rules: every answer must be clearly supported by (or, for NOT GIVEN, clearly absent from) the passage; vary the answers (not all TRUE / not all A); instructions must be written exactly like real IELTS instructions.
VOCABULARY: list ${sp.vocab} useful words/phrases from the passage for a ${L} learner (include the target words you used), in dictionary (lemma) form.${avoid.length?`\nThe learner has studied these recently — do NOT put them in the vocabulary list and prefer other words: ${avoid.join(', ')}.`:''}
Return exactly this JSON shape (omit unused group fields):
{"title":"","paragraphs":[{"label":"A","text":""}],"groups":[{"type":"","instructions":"","limit":"","title":"","text":"","headings":[],"list":[],"questions":[{"q":"","options":[],"answer":"","span":1,"accept":[],"explain_vi":"giải thích ngắn bằng tiếng Việt, nêu đoạn nào","evidence":"exact sentence or phrase copied from the passage, empty for NOT GIVEN"}]}],"vocab":[{"term":"","pos":"n|v|adj|adv|phr","ipa_uk":"/.../","ipa_us":"/.../","vi":"nghĩa tiếng Việt theo ngữ cảnh bài","en":"short learner's dictionary definition","example":"the sentence from the passage that contains it","cefr":"B1"}]}`;
  R.busy=true;const btn=$('rd-start');if(btn){btn.disabled=true;btn.innerHTML=`<i class="fa-solid fa-spinner fa-spin"></i> Đang soạn đề ${L} về “${esc(tm.title)}”… (20–60 giây)`;}
  try{const raw=await this.aiJSON(sys,user);const test=this.rdNormalize(raw,{level:L,topicKey:tk,topicTitle:tm.title,minutes:mins,source:this.aiProvider(),angle});this.rdBegin(test);}
  catch(e){if(!e.cancel)this.toast(e.message,'error');const b=$('rd-start');if(b){b.disabled=false;b.innerHTML=`${ico('redo','w-6 h-6')}Thử tạo lại`;}}
  finally{R.busy=false;}
 },
 rdNormalize(raw,meta){
  if(!raw||!Array.isArray(raw.paragraphs)||!Array.isArray(raw.groups))throw new Error('Đề AI tạo bị thiếu nội dung — hãy thử lại.');
  const paragraphs=raw.paragraphs.map((p,i)=>({label:String((p&&p.label)||String.fromCharCode(65+i)).replace(/[^A-Z]/gi,'').toUpperCase().slice(0,1)||String.fromCharCode(65+i),text:String((p&&p.text)||(typeof p==='string'?p:'')).trim()})).filter(p=>p.text);
  const letters=paragraphs.map(p=>p.label);const groups=[];
  raw.groups.forEach(g=>{
   let type=String(g.type||'').toLowerCase().replace(/[\s-]+/g,'_').replace(/[^a-z_]/g,'');
   type=({true_false:'tf',true_false_not_given:'tfng',yes_no_not_given:'ynng',multiple_choice:'mcq',choose_two:'multi',matching_headings:'headings',matching_information:'match_info',matching_sentence_endings:'sentence_endings',sentence_completion:'gap',note_completion:'notes',summary_completion:'summary',short_answer:'short'})[type]||type;
   if(!RD_TYPES[type])return;
   const headings=stripSeq(g.headings,ROMAN);
   const list=stripSeq(g.list||g.options,LETTERS.split(''));
   const letterOf=(ans,arr)=>{ans=String(ans||'').trim();if(/^[A-L]$/i.test(ans))return ans.toUpperCase();const m=ans.match(/^([A-L])[.):\s]/i);if(m)return m[1].toUpperCase();const k=arr.findIndex(o=>rdNorm(o)===rdNorm(ans));return k>=0?LETTERS[k]:'';};
   const qs=(g.questions||[]).map(q=>{
    let ans=Array.isArray(q.answer)?q.answer.join(', '):String(q.answer==null?'':q.answer).trim();const opts=stripSeq(q.options,LETTERS.split(''));let span=1;
    if(type==='tf'||type==='tfng'||type==='ynng'){const u=ans.toUpperCase().replace(/[^A-Z ]/g,'').trim();ans=/^(T|TRUE)$/.test(u)?'TRUE':/^(F|FALSE)$/.test(u)?'FALSE':/^(Y|YES)$/.test(u)?'YES':/^(N|NO)$/.test(u)?'NO':/^(NG|NOT GIVEN|NOTGIVEN)$/.test(u)?'NOT GIVEN':'';if(type==='tf'&&ans==='NOT GIVEN')ans='';if(type==='ynng'&&(ans==='TRUE'||ans==='FALSE'))ans=ans==='TRUE'?'YES':'NO';if(type==='tfng'&&(ans==='YES'||ans==='NO'))ans=ans==='YES'?'TRUE':'FALSE';}
    else if(type==='mcq'){ans=letterOf(ans,opts);if(opts.length<3||LETTERS.indexOf(ans)>=opts.length)ans='';}
    else if(type==='multi'){const ls=[...new Set(ans.split(/[,;&\s]+|and/i).map(x=>letterOf(x,opts)).filter(Boolean))].sort();span=Math.max(1,parseInt(q.span,10)||ls.length);ans=ls.length>=2&&opts.length>=4&&ls.every(l=>LETTERS.indexOf(l)<opts.length)?ls.join(','):'';span=ls.length;}
    else if(type==='headings'){if(/^\d+$/.test(ans))ans=ROMAN[parseInt(ans,10)-1]||'';ans=ans.toLowerCase().replace(/[^ivx]/g,'');if(!headings.length||ROMAN.indexOf(ans)<0||ROMAN.indexOf(ans)>=headings.length)ans='';}
    else if(type==='match_info'){ans=ans.toUpperCase().replace(/[^A-Z]/g,'').slice(0,1);if(!letters.includes(ans))ans='';}
    else if(type==='matching_features'||type==='sentence_endings'){ans=letterOf(ans,list);if(!list.length||LETTERS.indexOf(ans)>=list.length)ans='';}
    else if(type==='summary'&&list.length){ans=letterOf(ans,list);if(LETTERS.indexOf(ans)>=list.length)ans='';}
    return{q:String(q.q||q.question||'').trim(),options:opts,answer:ans,span,accept:(q.accept||[]).map(String),explain:String(q.explain_vi||q.explain||''),evidence:String(q.evidence||'')};
   }).filter(q=>q.answer&&(q.q||type==='summary'));
   if(!qs.length)return;
   let text=String(g.text||'');if(type==='summary'){const ph=(text.match(/\[\d+\]/g)||[]).length;if(ph<qs.length){text='';if(qs.some(q=>!q.q))return;}}
   groups.push({type,instructions:String(g.instructions||''),limit:String(g.limit||''),title:String(g.title||''),text,headings,list,questions:qs});
  });
  let n=0;groups.forEach(g=>g.questions.forEach(q=>{q.n=n+1;n+=qSpan(q);}));
  if(paragraphs.length<2||n<3)throw new Error('Đề AI tạo chưa đạt (thiếu câu hỏi) — hãy bấm tạo lại.');
  const recent=new Set(this.data.prefs.readSeen||[]);const seen=new Set();
  let vocab=(raw.vocab||[]).map(v=>({term:String(v.term||'').trim(),pos:normPos(v.pos)||'',ipaUK:v.ipa_uk||'',ipaUS:v.ipa_us||'',vi:String(v.vi||''),en:String(v.en||''),example:String(v.example||''),cefr:String(v.cefr||'').toUpperCase().slice(0,2)})).filter(v=>v.term&&v.vi&&!seen.has(v.term.toLowerCase())&&seen.add(v.term.toLowerCase()));
  vocab.forEach(v=>{v.rep=recent.has(v.term.toLowerCase());});const fresh=vocab.filter(v=>!v.rep);if(fresh.length>=10)vocab=fresh;
  return Object.assign({id:uid('rd'),title:String(raw.title||'Reading').trim(),paragraphs,groups,vocab,created:Date.now()},meta);
 },
 startSample(){const T=JSON.parse(JSON.stringify(RD_SAMPLE));T.id=uid('rd');T.created=Date.now();T.groups.forEach(g=>{g.headings=g.headings||[];g.list=g.list||[];g.questions.forEach(q=>{q.options=q.options||[];q.accept=q.accept||[];});});let n=0;T.groups.forEach(g=>g.questions.forEach(q=>{q.n=n+1;n+=qSpan(q);}));this.rdBegin(T);},
 rdBegin(test){const R=this.rd;Object.assign(R,{screen:'test',test,answers:{},hl:[],start:Date.now(),limit:R.mode==='practice'?0:test.minutes*60,tab:'passage',result:null});
  const seen=this.data.prefs.readSeen||[];this.data.prefs.readSeen=[...test.vocab.map(v=>v.term.toLowerCase()),...seen.filter(x=>!test.vocab.some(v=>v.term.toLowerCase()===x))].slice(0,300);this.save();
  this.rdPersistCur();this.renderReading();window.scrollTo({top:0});},
 rdPersistCur(){const st=rdLoad();const R=this.rd;st.cur=R.screen==='test'?{test:R.test,answers:R.answers,hl:R.hl,start:R.start,limit:R.limit,mode:R.mode}:null;rdSave(st);},

 /* ================= Làm bài ================= */
 rdLeft(){const R=this.rd;return R.limit?R.limit-(Date.now()-R.start)/1000:Infinity;},
 rdStopTimer(){clearInterval(this._rdTimer);this._rdTimer=null;},
 rdTick(){const R=this.rd;if(!R||R.screen!=='test'||this.view!=='reading')return this.rdStopTimer();const el=$('rd-timer');
  if(!R.limit){if(el)el.textContent=fmtTime((Date.now()-R.start)/1000);return;}
  const left=this.rdLeft();if(el){el.textContent=fmtTime(left);el.classList.toggle('text-rose-600',left<=120);el.classList.toggle('animate-pulse',left<=60);}
  if(left<=300&&!R._warn5&&R.limit>600){R._warn5=true;this.toast('Còn 5 phút');}
  if(left<=0){this.rdStopTimer();this.submitReading(true);}},
 rdTotal(T){return T.groups.reduce((a,g)=>a+g.questions.reduce((b,q)=>b+qSpan(q),0),0);},
 rdAnswered(){const R=this.rd;return R.test.groups.reduce((a,g)=>a+g.questions.reduce((b,q)=>{const v=String(R.answers[q.n]||'').trim();return b+(q.span>1?Math.min(q.span,v?v.split(',').length:0):v?1:0);},0),0);},
 renderReadTest(){
  const R=this.rd,T=R.test;if(this.rdLeft()<=0)return this.submitReading(true);
  const total=this.rdTotal(T);const done=this.rdAnswered();const fs=this.data.prefs.readFs||1;
  const nav=T.groups.flatMap(g=>g.questions).map(q=>`<button type="button" data-nav-q="${q.n}" data-act="rd-go-q" data-q="${q.n}" class="rd-nav w-8 h-8 rounded-lg text-xs font-bold border-2 ${String(R.answers[q.n]||'').trim()?'rd-done':''}">${q.n}${q.span>1?'+':''}</button>`).join('');
  $('view-reading').innerHTML=`<div class="max-w-6xl mx-auto space-y-3">
   <div class="card p-3 space-y-2 sticky top-[4.25rem] z-20">
    <div class="flex items-center gap-2 sm:gap-3"><span class="chip text-white ${LEVEL_COLOR[T.level]}">${T.level}</span><p class="font-semibold truncate flex-1 text-sm sm:text-base">${esc(T.title)}</p>
     <span class="text-xs text-slate-500 hidden sm:inline"><b id="rd-done">${done}</b>/${total} câu</span>
     <span class="flex items-center gap-1 font-mono font-bold text-lg" title="${R.limit?'Thời gian còn lại':'Thời gian đã làm (chế độ luyện tập)'}">${ico('wait','w-5 h-5')}<span id="rd-timer">${R.limit?fmtTime(this.rdLeft()):fmtTime((Date.now()-R.start)/1000)}</span></span>
     <button class="btn-primary py-2" onclick="app.submitReading()">Nộp bài</button></div>
    <div class="hidden lg:flex flex-wrap gap-1 items-center">${nav}<span class="flex-1"></span><button class="btn-soft text-xs py-1 px-2" onclick="app.rdFont(-1)" title="Chữ nhỏ hơn">A−</button><button class="btn-soft text-xs py-1 px-2" onclick="app.rdFont(1)" title="Chữ to hơn">A+</button></div>
   </div>
   <div class="lg:hidden flex gap-2 items-center"><div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-sm font-semibold flex-1"><button class="seg flex-1 ${R.tab==='passage'?'on':''}" onclick="app.rdTab('passage')">Bài đọc</button><button class="seg flex-1 ${R.tab==='q'?'on':''}" onclick="app.rdTab('q')">Câu hỏi (<span id="rd-done2">${done}</span>/${total})</button></div><button class="btn-soft text-xs py-2 px-2" onclick="app.rdFont(-1)">A−</button><button class="btn-soft text-xs py-2 px-2" onclick="app.rdFont(1)">A+</button></div>
   <div class="grid lg:grid-cols-2 gap-4">
    <div class="${R.tab==='passage'?'':'hidden'} lg:block card p-5 sm:p-6 lg:max-h-[calc(100vh-13rem)] lg:overflow-y-auto" id="rd-pbox">${this.rdPassageHtml(T,null,R.hl,fs)}<p class="text-[11px] text-slate-400 mt-4">${ico('crayon','w-4 h-4 inline -mt-0.5')} Bôi đen để <b>tô sáng</b> ý quan trọng (chạm vào chỗ tô để xóa). Tra nghĩa từ sẽ mở sau khi nộp bài.</p><button class="btn-soft w-full mt-3 lg:hidden" onclick="app.rdTab('q')">Sang phần câu hỏi →</button></div>
    <div class="${R.tab==='q'?'':'hidden'} lg:block space-y-4 lg:max-h-[calc(100vh-13rem)] lg:overflow-y-auto lg:pr-1" id="rd-qbox"><div class="lg:hidden flex flex-wrap gap-1">${nav}</div>${T.groups.map(g=>this.rdGroupHtml(g,R.answers,null)).join('')}<button class="btn-primary w-full py-3" onclick="app.submitReading()">Nộp bài</button></div>
   </div></div>`;
  this.rdStopTimer();this._rdTimer=setInterval(()=>this.rdTick(),1000);this.rdBindSelect();
 },
 rdTab(t){this.rd.tab=t;this.renderReadTest();window.scrollTo({top:0});},
 rdFont(d){const v=Math.max(0.85,Math.min(1.4,(this.data.prefs.readFs||1)+d*0.1));this.data.prefs.readFs=Math.round(v*100)/100;this.save();const p=$('rd-passage');if(p)p.style.fontSize=(v*16)+'px';},
 rdGoQ(n){const R=this.rd;if(window.innerWidth<1024&&R.tab!=='q'){R.tab='q';this.renderReadTest();}const el=$('rq-'+n);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('ring-2','ring-brand-500','rounded-xl');setTimeout(()=>el.classList.remove('ring-2','ring-brand-500','rounded-xl'),1200);}},
 rdPassageHtml(T,marks,hl,fs){
  return`<p class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">${esc(T.topicTitle||'')} · Reading passage</p><h2 class="text-xl sm:text-2xl font-bold mb-4">${esc(T.title)}</h2>
   <div id="rd-passage" class="space-y-3.5 leading-relaxed" style="font-size:${(fs||this.data.prefs.readFs||1)*16}px">${T.paragraphs.map((p,pi)=>{let h=esc(p.text);
    (hl||[]).filter(x=>x.p===pi).forEach((x)=>{const e=esc(x.t);if(e&&h.includes(e))h=h.replace(e,`<mark class="rd-hl rounded px-0.5 bg-lime-200/80 dark:bg-lime-400/30 text-inherit cursor-pointer" data-act="rd-remove-hl" data-pi="${pi}" data-text="${esc(x.t)}">${e}</mark>`);});
    (marks||[]).forEach(m=>{const e=esc(m.text);if(e.length>3&&h.includes(e))h=h.replace(e,`<mark data-q="${m.n}" class="rd-ev rounded px-0.5 bg-amber-200/70 dark:bg-amber-400/30 text-inherit">${e}<sup class="text-[10px] font-bold text-amber-700 dark:text-amber-300 ml-0.5">${m.n}</sup></mark>`);});
    const tr=T.trans&&T.trans[pi];
    return`<div data-pi="${pi}"><p><b class="text-brand-600 mr-1.5">${esc(p.label)}</b>${h}</p>${marks?`<div class="flex gap-3 mt-1 text-[11px]"><button type="button" class="text-slate-400 hover:text-brand-600" data-act="rd-speak-para" data-pi="${pi}">${ico('listen','w-4 h-4 inline -mt-0.5')} Nghe đoạn</button><button type="button" class="text-slate-400 hover:text-brand-600" data-act="rd-translate" data-pi="${pi}">${ico('globe','w-4 h-4 inline -mt-0.5')} ${tr?'Ẩn bản dịch':'Dịch đoạn'}</button></div>${tr&&tr!=='…'?`<p class="mt-1 text-sm text-slate-500 italic border-l-2 border-brand-300 pl-2">${esc(tr)}</p>`:tr==='…'?'<p class="text-xs text-slate-400"><i class="fa-solid fa-spinner fa-spin"></i> Đang dịch…</p>':''}`:''}</div>`;}).join('')}</div>`;
 },
 rdChoice(n,v,cls){const on=String(this.rd.answers[n]||'').split(',').includes(v);return`data-v="${esc(v)}" class="rd-opt ${cls} ${on?'rd-on':''}"`;},
 rdGroupHtml(g,A,res){
  const qs=g.questions;const first=qs[0].n,lastQ=qs[qs.length-1];const last=lastQ.n+qSpan(lastQ)-1;const dis=res?'disabled':'';
  const mark=q=>{if(!res)return'';const r=res[q.n];return r.ok?`<span class="text-emerald-600 text-xs ml-1"><i class="fa-solid fa-circle-check"></i></span>`:`<span class="text-rose-500 text-xs ml-1"><i class="fa-solid fa-circle-xmark"></i></span>`;};
  const fb=q=>{if(!res)return'';const r=res[q.n];return`<div class="mt-1.5 text-xs rounded-lg p-2 ${r.ok?'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200':r.pts?'bg-amber-500/10 text-amber-800 dark:text-amber-200':'bg-rose-500/10 text-rose-800 dark:text-rose-200'}">${r.ok?'Đúng':`Bạn chọn: <b>${esc(r.user||'(bỏ trống)')}</b> · Đáp án: <b>${esc(this.rdAnsLabel(g,q))}</b>${q.span>1?` · được ${r.pts}/${q.span} điểm`:''}`}${q.explain?`<p class="mt-1 text-slate-600 dark:text-slate-300">${esc(q.explain)}</p>`:''}${q.evidence?`<button type="button" class="mt-1 underline text-brand-600" data-act="rd-evidence" data-q="${q.n}">Xem câu trong bài</button>`:''}</div>`;};
  const sel=(q,opts)=>`<select ${dis} class="input py-1.5 w-auto max-w-[12rem] shrink-0" data-rd-ans="${q.n}"><option value="">—</option>${opts.map(o=>`<option value="${esc(o[0])}" ${A[q.n]===o[0]?'selected':''}>${esc(o[1])}</option>`).join('')}</select>`;
  const inp=q=>`<input ${dis} value="${esc(A[q.n]||'')}" data-rd-ans="${q.n}" class="inline-block w-36 px-2 py-1 mx-1 rounded-lg border-2 border-slate-200 dark:border-ink-line bg-white dark:bg-ink-card text-sm" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${q.n}">`;
  const box=(title,items,labels)=>`<div class="rounded-xl bg-slate-50 dark:bg-white/5 p-3 text-sm space-y-0.5 mb-2">${title?`<p class="font-semibold text-xs uppercase text-slate-400">${title}</p>`:''}${items.map((h,i)=>`<p><b class="inline-block w-8">${labels[i]}</b>${esc(h)}</p>`).join('')}</div>`;
  const wrap=(q,inner)=>`<div id="rq-${q.n}" class="py-2.5 scroll-mt-40">${inner}${fb(q)}</div>`;
  let body='';const t=g.type;
  if(t==='tf'||t==='tfng'||t==='ynng'){const ch=t==='tf'?['TRUE','FALSE']:t==='ynng'?['YES','NO','NOT GIVEN']:['TRUE','FALSE','NOT GIVEN'];
   body=qs.map(q=>wrap(q,`<p class="text-sm"><b class="mr-1">${q.n}.</b>${esc(q.q)}${mark(q)}</p><div class="flex flex-wrap gap-1.5 mt-1.5">${ch.map(c=>`<button type="button" ${dis} data-act="rd-answer" data-q="${q.n}" ${this.rdChoice(q.n,c,'px-2.5 py-1 rounded-lg text-xs font-bold')} ${res&&q.answer===c?'data-right="1"':''}>${c}</button>`).join('')}</div>`)).join('');}
  else if(t==='mcq'||t==='multi'){body=qs.map(q=>wrap(q,`<p class="text-sm font-medium"><b class="mr-1">${q.n}${q.span>1?'–'+(q.n+q.span-1):''}.</b>${esc(q.q)}${q.span>1?` <span class="chip bg-brand-500/10 text-brand-600">chọn ${q.span}</span>`:''}${mark(q)}</p><div class="space-y-1 mt-1.5">${q.options.map((o,i)=>{const L=LETTERS[i];return`<button type="button" ${dis} data-act="rd-answer" data-q="${q.n}" data-multi="${q.span>1?q.span:0}" ${this.rdChoice(q.n,L,'rd-mc w-full text-left flex gap-2 items-start px-3 py-2 rounded-xl text-sm')} ${res&&q.answer.split(',').includes(L)?'data-right="1"':''}><b>${L}</b><span>${esc(o)}</span></button>`;}).join('')}</div>`)).join('');}
  else if(t==='headings'){body=box('List of headings',g.headings,ROMAN)+qs.map(q=>wrap(q,`<label class="text-sm flex items-center gap-2 flex-wrap"><b>${q.n}.</b>${esc(q.q)}${sel(q,g.headings.map((h,i)=>[ROMAN[i],ROMAN[i]]))}${mark(q)}</label>`)).join('');}
  else if(t==='match_info'){const ls=this.rd.test.paragraphs.map(p=>p.label);body=qs.map(q=>wrap(q,`<label class="text-sm flex items-start gap-2"><b>${q.n}.</b><span class="flex-1">${esc(q.q)}${mark(q)}</span>${sel(q,ls.map(l=>[l,l]))}</label>`)).join('');}
  else if(t==='matching_features'||t==='sentence_endings'){body=box(t==='matching_features'?'List':'Endings',g.list,LETTERS)+qs.map(q=>wrap(q,`<label class="text-sm flex items-start gap-2"><b>${q.n}.</b><span class="flex-1">${esc(q.q)}${t==='sentence_endings'?' …':''}${mark(q)}</span>${sel(q,g.list.map((h,i)=>[LETTERS[i],LETTERS[i]]))}</label>`)).join('');}
  else if(t==='summary'&&g.text){const hasBox=g.list.length>0;let k=0;const txt=esc(g.text).replace(/\[\d+\]/g,()=>{const q=qs[k++];if(!q)return'____';return`<span id="rq-${q.n}" class="scroll-mt-40"><b class="text-brand-600">${q.n}</b>${hasBox?sel(q,g.list.map((h,i)=>[LETTERS[i],LETTERS[i]])):inp(q)}${mark(q)}</span>`;});
   body=(hasBox?box('Word box',g.list,LETTERS):'')+`<p class="text-sm leading-[2.4] py-2">${txt}</p>`+(res?qs.map(q=>`<div class="text-xs"><b>${q.n}.</b>${fb(q)}</div>`).join(''):'');}
  else{body=(t==='notes'&&g.title?`<p class="font-semibold text-sm mt-1">${esc(g.title)}</p>`:'')+`<div class="${t==='notes'?'pl-3 border-l-2 border-brand-300':''}">`+qs.map(q=>{const parts=esc(q.q).split(/_{3,}|…{1,}|\.{4,}/);return wrap(q,`<div class="text-sm leading-loose">${t==='notes'?'• ':''}<b class="mr-1">${q.n}.</b>${parts.length>1?parts[0]+inp(q)+parts.slice(1).join(''):esc(q.q)+'<br>'+inp(q)}${mark(q)}</div>`);}).join('')+'</div>';}
  return`<div class="card p-4 sm:p-5"><p class="font-bold">Questions ${first}${last>first?'–'+last:''} <span class="chip bg-slate-500/10 text-slate-500 ml-1" title="${esc(RD_TYPE_VI[t])}">${RD_TYPES[t].label}</span></p><p class="text-sm text-slate-500 italic mt-1">${esc(g.instructions||'')}${g.limit&&!/WORD|NUMBER/i.test(g.instructions||'')?` (${esc(g.limit)})`:''}</p><div class="divide-y divide-slate-100 dark:divide-ink-line mt-1">${body}</div></div>`;
 },
 rdAnswer(n,v,multi){const R=this.rd;if(R.screen!=='test')return;
  if(multi){const cur=String(R.answers[n]||'').split(',').filter(Boolean);const i=cur.indexOf(v);if(i>=0)cur.splice(i,1);else{cur.push(v);while(cur.length>multi)cur.shift();}R.answers[n]=cur.sort().join(',');}
  else R.answers[n]=v;
  const box=$('rq-'+n);if(box){const vals=String(R.answers[n]||'').split(',');box.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('rd-on',vals.includes(b.dataset.v)));}
  const filled=!!String(R.answers[n]||'').trim();document.querySelectorAll(`[data-nav-q="${n}"]`).forEach(b=>b.classList.toggle('rd-done',filled));
  const d=this.rdAnswered();['rd-done','rd-done2'].forEach(id=>{const e=$(id);if(e)e.textContent=d;});
  clearTimeout(this._rdSaveT);this._rdSaveT=setTimeout(()=>this.rdPersistCur(),300);
 },
 rdAnsLabel(g,q){const t=g.type;if(t==='mcq')return`${q.answer}. ${q.options[LETTERS.indexOf(q.answer)]||''}`;if(t==='multi')return q.answer.split(',').map(l=>`${l}. ${q.options[LETTERS.indexOf(l)]||''}`).join(' · ');if(t==='headings')return`${q.answer} — ${g.headings[ROMAN.indexOf(q.answer)]||''}`;
  if(t==='matching_features'||t==='sentence_endings'||(t==='summary'&&g.list.length))return`${q.answer} — ${g.list[LETTERS.indexOf(q.answer)]||''}`;return q.answer;},
 rdCheck(g,q,u){return rdCheckAnswer(g,q,u);},
 rdUserLabel(g,q,u){if(!u)return'';const t=g.type;if(t==='mcq')return`${u}. ${q.options[LETTERS.indexOf(u)]||''}`;if(t==='multi')return u.split(',').join(', ');if(t==='matching_features'||t==='sentence_endings'||(t==='summary'&&g.list.length))return`${u} — ${g.list[LETTERS.indexOf(u)]||''}`;return u;},
 submitReading(timeout){
  const R=this.rd;if(!R||R.screen!=='test')return;const T=R.test;const total=this.rdTotal(T);const done=this.rdAnswered();
  if(!timeout&&done<total&&!R._confirmed){return this.confirm('Nộp bài?',`Bạn còn ${total-done} câu chưa trả lời. Vẫn nộp bài?`,()=>{R._confirmed=true;this.submitReading();});}
  this.rdStopTimer();this.rdHideHl();const res={};let ok=0;const ts=this.data.prefs.readTypes=this.data.prefs.readTypes||{};
  const missedEvidence=[];
  T.groups.forEach(g=>{const s=ts[g.type]=ts[g.type]||{ok:0,n:0};g.questions.forEach(q=>{const u=R.answers[q.n]||'';const pts=this.rdCheck(g,q,u);ok+=pts;s.ok+=pts;s.n+=qSpan(q);res[q.n]={ok:pts===qSpan(q),pts,user:this.rdUserLabel(g,q,u)};if(pts<qSpan(q)&&q.evidence)missedEvidence.push(q.evidence.toLowerCase());});});
  const sec=R.limit?Math.min(R.limit,(Date.now()-R.start)/1000):(Date.now()-R.start)/1000;R.result={ok,n:total,res,sec,timeout:!!timeout,mode:R.mode};R.screen='result';R.tab='passage';R._confirmed=false;R._warn5=false;
  const h=this.data.prefs.readHist=this.data.prefs.readHist||[];h.unshift({id:T.id,t:Date.now(),level:T.level,topic:T.topicTitle,title:T.title,ok,n:total,sec:Math.round(sec),types:T.groups.map(g=>g.type),angle:T.angle||''});this.data.prefs.readHist=h.slice(0,60);
  // Ghi nhận từ liên quan câu làm sai từ bài Reading gần đây cho Sổ ôn 7 ngày
  if(missedEvidence.length&&Array.isArray(T.vocab)){
   const matched=T.vocab.filter(v=>missedEvidence.some(ev=>ev.includes(v.term.toLowerCase()))).map(v=>v.term.toLowerCase());
   const fallback=matched.length?matched:T.vocab.slice(0,4).map(v=>v.term.toLowerCase());
   const prev=Array.isArray(this.data.prefs.readMissed)?this.data.prefs.readMissed:[];
   this.data.prefs.readMissed=[...new Set([...fallback,...prev])].slice(0,24);
  }
  const d=this.today();d.read=(d.read||0)+1;this.save();
  const st=rdLoad();st.cur=null;st.tests=[{test:T,answers:R.answers,result:R.result,hl:R.hl},...(st.tests||[]).filter(x=>x.test&&x.test.id!==T.id)].slice(0,8);rdSave(st);
  R.pick=new Set(T.vocab.map(v=>v.term.toLowerCase()));
  this.playSound(ok/total>=0.7?'win':'correct');if(timeout)this.toast('Hết giờ — bài đã được nộp tự động');
  this.renderReading();window.scrollTo({top:0});
 },
 rdReview(id){const st=rdLoad();const x=(st.tests||[]).find(t=>t.test&&t.test.id===id);if(!x)return this.toast('Bài này không còn lưu trên thiết bị');Object.assign(this.rd,{screen:'result',test:x.test,answers:x.answers,result:x.result,hl:x.hl||[],tab:'passage',pick:new Set(x.test.vocab.map(v=>v.term.toLowerCase()))});this.renderReading();window.scrollTo({top:0});},
 rdSaveTest(){const R=this.rd;const st=rdLoad();const x=(st.tests||[]).find(t=>t.test&&t.test.id===R.test.id);if(x){x.test=R.test;rdSave(st);}},

 /* ================= Kết quả ================= */
 renderReadResult(){
  const R=this.rd,T=R.test,r=R.result;const pct=Math.round(r.ok/r.n*100);const tier=pct>=80?['Xuất sắc','#10b981']:pct>=60?['Khá tốt','#0ea5e9']:pct>=40?['Trung bình','#f59e0b']:['Cần luyện thêm','#f43f5e'];
  const C=2*Math.PI*42,len=pct/100*C;const marks=T.groups.flatMap(g=>g.questions.filter(q=>q.evidence).map(q=>({n:q.n,text:q.evidence})));
  const byType=T.groups.map(g=>{const pts=g.questions.reduce((a,q)=>a+r.res[q.n].pts,0),n=g.questions.reduce((a,q)=>a+qSpan(q),0);return`<span class="chip ${pts===n?'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300':pts/n>=0.5?'bg-amber-500/15 text-amber-700 dark:text-amber-300':'bg-rose-500/15 text-rose-700 dark:text-rose-300'}">${RD_TYPES[g.type].label}: ${pts}/${n}</span>`;}).join('');
  const tab=R.tab||'passage';
  $('view-reading').innerHTML=`<div class="max-w-6xl mx-auto space-y-4">
   <div class="card p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
    <svg viewBox="0 0 100 100" class="w-28 h-28 -rotate-90 shrink-0"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" class="text-slate-100 dark:text-white/10" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="${tier[1]}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${len} ${C}"/><text x="50" y="50" transform="rotate(90 50 50)" text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="800" fill="${tier[1]}">${r.ok}/${r.n}</text></svg>
    <div class="flex-1 text-center sm:text-left space-y-1.5"><p class="text-2xl font-bold" style="color:${tier[1]}">${tier[0]} · ${pct}%</p><p class="text-sm text-slate-500">${esc(T.title)} · ${T.level} · ${esc(T.topicTitle||'')}</p><p class="text-sm text-slate-500">Thời gian: <b>${fmtTime(r.sec)}</b>${r.mode==='practice'?' (luyện tập)':` / ${T.minutes} phút${r.timeout?' (hết giờ)':''}`}${['B2','C1','C2'].includes(T.level)?` · Band IELTS quy đổi ước tính: <b>${ieltsBand(r.ok,r.n)}</b>`:''}</p><div class="flex flex-wrap gap-1 justify-center sm:justify-start">${byType}</div></div>
    <div class="flex flex-wrap gap-2 justify-center"><button class="btn-soft" onclick="app.rd.screen='home';app.renderReading()">${ico('prev','w-5 h-5')}Trang Reading</button><button class="btn-primary" onclick="app.rdNewSame()">${ico('redo','w-5 h-5')}Làm đề mới</button></div>
   </div>
   ${this.rdAskHtml()}
   <div class="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 text-sm font-semibold w-full lg:w-auto">${[['passage','Bài đọc'],['answers','Đáp án'],['vocab',`Từ vựng (${T.vocab.length})`]].map(([k,l])=>`<button type="button" class="seg flex-1 lg:flex-none ${tab===k?'on':''} ${k==='answers'?'lg:hidden':''}" data-act="rd-tab" data-v="${esc(k)}">${esc(l)}</button>`).join('')}</div>
   <div class="grid lg:grid-cols-2 gap-4">
    <div class="${tab==='passage'?'':'hidden'} ${tab!=='vocab'?'lg:block':''} card p-5 sm:p-6 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto"><div class="rounded-xl bg-brand-500/10 text-brand-700 dark:text-brand-300 text-xs p-2.5 mb-3">${ico('search','w-4 h-4 inline -mt-0.5')} <b>Bôi đen (nhấn giữ) một từ</b> để xem toàn bộ nghĩa theo từ loại. Tô vàng = câu chứa đáp án (số nhỏ là số câu).</div>${this.rdPassageHtml(T,marks,R.hl)}</div>
    <div class="${tab==='answers'?'':'hidden'} ${tab!=='vocab'?'lg:block':''} space-y-4 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto lg:pr-1">${T.groups.map(g=>this.rdGroupHtml(g,R.answers,r.res)).join('')}</div>
    <div class="${tab==='vocab'?'':'hidden'} lg:col-span-2">${this.rdVocabHtml()}</div>
   </div></div>`;
  this.rdBindSelect();
 },
 rdNewSame(){const R=this.rd;R.screen='home';this.renderReading();setTimeout(()=>this.hasAI()?this.startReading():this.startSample(),30);},
 rdAskHtml(){
  const R=this.rd,T=R.test;const mine=this.sets.filter(s=>!s.preset);const folders=[...new Set(mine.map(s=>s.folder||''))].sort((a,b)=>a.localeCompare(b));
  const lastF=this.data.prefs.readFolder;const f=R.folder!==undefined?R.folder:(lastF!==undefined&&(folders.includes(lastF)||lastF==='__NEW__')?lastF:(folders.includes('Reading')?'Reading':folders[0]!==undefined?folders[0]:'__NEW__'));R.folder=f;
  const inF=f==='__NEW__'?[]:mine.filter(s=>(s.folder||'')===f);const lastS=this.data.prefs.readTarget;const sid=R.setId&&(R.setId==='__NEW__'||inF.some(s=>s.id===R.setId))?R.setId:(inF.find(s=>s.id===lastS)||inF[0]||{id:'__NEW__'}).id;R.setId=sid;
  const n=R.pick?R.pick.size:T.vocab.length;
  return`<div class="card p-4 sm:p-5 border-2 border-brand-500/30 space-y-3" id="rd-ask">
   <div class="flex items-start gap-3">${ico('add','w-9 h-9 shrink-0')}<div class="flex-1"><p class="font-bold">Thêm <span id="rd-askn">${n}</span> từ vựng của bài vào thư mục bạn chọn?</p><p class="text-xs text-slate-500">Tự bỏ qua từ đã có trong học phần · mỗi từ mới tự có phiên âm IPA & âm thanh từ từ điển. Bỏ chọn từ ở tab “Từ vựng”.</p></div></div>
   <div class="grid sm:grid-cols-2 gap-2">
    <label class="block"><span class="label">Thư mục</span><select class="input py-2" onchange="app.rd.folder=this.value;app.rd.setId=null;app.rdRefreshAsk()">${folders.map(x=>`<option value="${esc(x)}" ${x===f?'selected':''}>${esc(x||'Chưa phân loại')}</option>`).join('')}<option value="__NEW__" ${f==='__NEW__'?'selected':''}>+ Thư mục mới…</option></select>${f==='__NEW__'?`<input id="rd-newfolder" class="input py-2 mt-1.5" value="${esc(R.newFolder||'Reading')}" oninput="app.rd.newFolder=this.value" placeholder="Tên thư mục mới">`:''}</label>
    <label class="block"><span class="label">Học phần trong thư mục</span><select id="rd-target" class="input py-2" onchange="app.rd.setId=this.value;app.rdRefreshAsk()">${inF.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${esc(s.title)} (${s.cards.length} từ)</option>`).join('')}<option value="__NEW__" ${sid==='__NEW__'?'selected':''}>+ Học phần mới…</option></select>${sid==='__NEW__'?`<input id="rd-newname" class="input py-2 mt-1.5" value="${esc(R.newName||('Reading '+T.level+' – '+T.title).slice(0,60))}" oninput="app.rd.newName=this.value" placeholder="Tên học phần mới">`:''}</label>
   </div>
   <div class="flex flex-wrap gap-2 items-center"><button id="rd-addbtn" class="btn-primary" onclick="app.rdAddVocab()">${ico('plus','w-5 h-5')}Thêm từ mới</button><button class="btn-soft" onclick="app.rdExport('docx')">${ico('download','w-5 h-5')}Word (bảng 2 cột)</button><button class="btn-soft" onclick="app.rdExport('pdf')">${ico('download','w-5 h-5')}PDF (bảng 2 cột)</button><label class="text-xs text-slate-500 flex items-center gap-1.5"><input type="checkbox" class="accent-indigo-600" ${this.data.prefs.readExportFull?'checked':''} onchange="app.data.prefs.readExportFull=this.checked;app.save()">Kèm bài đọc & đáp án</label></div>
   <p id="rd-addmsg" class="text-sm"></p></div>`;
 },
 rdRefreshAsk(){const el=$('rd-ask');if(!el)return;const t=document.createElement('div');t.innerHTML=this.rdAskHtml();el.replaceWith(t.firstElementChild);},
 rdShowEvidence(n){const R=this.rd;if(window.innerWidth<1024){R.tab='passage';this.renderReadResult();}const m=document.querySelector(`#rd-passage mark[data-q="${n}"]`);if(m){m.scrollIntoView({behavior:'smooth',block:'center'});m.classList.add('ring-2','ring-brand-500');setTimeout(()=>m.classList.remove('ring-2','ring-brand-500'),1800);}else this.toast('Không tìm thấy nguyên văn câu trong bài');},
 async rdTranslate(pi){const T=this.rd.test;T.trans=T.trans||{};if(T.trans[pi]&&T.trans[pi]!=='…'){delete T.trans[pi];return this.rdRerenderPassage();}
  T.trans[pi]='…';this.rdRerenderPassage();
  try{const r=await fetchT(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(T.paragraphs[pi].text)}`,9000);const js=await r.json();T.trans[pi]=(js[0]||[]).map(x=>x&&x[0]||'').join('').trim()||'(Không dịch được)';}
  catch(e){T.trans[pi]='(Không dịch được — kiểm tra mạng)';}
  this.rdSaveTest();this.rdRerenderPassage();},
 rdRerenderPassage(){const p=$('rd-passage');if(!p||!this.rd)return;const T=this.rd.test;const marks=T.groups.flatMap(g=>g.questions.filter(q=>q.evidence).map(q=>({n:q.n,text:q.evidence})));const t=document.createElement('div');t.innerHTML=this.rdPassageHtml(T,marks,this.rd.hl);p.replaceWith(t.querySelector('#rd-passage'));},
 rdSpeakPara(pi){try{if(speechSynthesis.speaking&&this._rdSpk===pi){speechSynthesis.cancel();this._rdSpk=null;return;}}catch(e){}this._rdSpk=pi;this.tts(this.rd.test.paragraphs[pi].text,this.accent);},
 rdVocabHtml(){
  const R=this.rd,T=R.test;const pick=R.pick||new Set();
  return`<div class="card p-4 sm:p-5 space-y-3"><div class="flex flex-wrap items-center gap-2 justify-between"><h3 class="font-bold flex items-center gap-2">${ico('dict','w-6 h-6')}Bộ từ vựng của bài <span id="rd-pickn" class="text-sm font-normal text-slate-500">(${pick.size}/${T.vocab.length} đã chọn)</span></h3>
   <div class="flex flex-wrap gap-2"><button type="button" class="btn-soft text-xs" data-act="rd-pick-all" data-on="${pick.size<T.vocab.length?'1':'0'}">${pick.size<T.vocab.length?'Chọn tất cả':'Bỏ chọn tất cả'}</button><button type="button" class="btn-soft text-xs" onclick="app.rdExport('docx')">${ico('download','w-4 h-4')}Word</button><button type="button" class="btn-soft text-xs" onclick="app.rdExport('pdf')">${ico('download','w-4 h-4')}PDF</button></div></div>
   <div class="divide-y divide-slate-100 dark:divide-ink-line">${T.vocab.map((v,i)=>{const k=v.term.toLowerCase();const loc=LOCAL_INDEX.get(k);const ipa=(this.accent==='us'?(v.ipaUS||loc&&loc.ipaUS):(v.ipaUK||loc&&loc.ipaUK))||'';const owned=this.ownedSetsOf(k);return`<label class="py-2.5 flex gap-3 items-start cursor-pointer"><input type="checkbox" class="mt-1 w-4 h-4 accent-indigo-600" ${pick.has(k)?'checked':''} data-rd-pick="${esc(k)}"><div class="flex-1 min-w-0"><div class="flex flex-wrap items-center gap-1.5"><b>${esc(v.term)}</b>${v.pos?`<span class="chip ${posColor(v.pos)}">${esc(v.pos)}</span>`:''}${v.cefr&&LEVEL_COLOR[v.cefr]?`<span class="chip text-white ${LEVEL_COLOR[v.cefr]}">${esc(v.cefr)}</span>`:''}<span class="ipa text-sm text-slate-500">${esc(ipa)}</span><button type="button" class="btn-icon w-7 h-7" aria-label="Nghe từ ${esc(v.term)}" data-act="rd-say" data-idx="${i}"><i class="fa-solid fa-volume-high text-xs"></i></button>${v.added?'<span class="chip bg-emerald-500/15 text-emerald-600">tự tra</span>':''}${v.rep?'<span class="chip bg-slate-500/15 text-slate-500">đã gặp</span>':''}${owned?`<span class="chip bg-amber-500/15 text-amber-700 dark:text-amber-300" title="${esc(owned)}">đã có trong học phần của bạn</span>`:''}</div><p class="text-sm">${esc(v.vi)}</p>${v.en?`<p class="text-xs text-slate-500">${esc(v.en)}</p>`:''}${v.example?`<p class="text-xs italic text-slate-500 mt-0.5">“${esc(v.example)}”</p>`:''}</div></label>`;}).join('')}</div></div>`;
 },
 ownedSetsOf(k){if(!this._ownIdx||this._ownIdxT!==this.sets.length+':'+this.sets.reduce((a,s)=>a+(s.preset?0:s.cards.length),0)){const m=new Map();this.sets.filter(s=>!s.preset).forEach(s=>s.cards.forEach(c=>{const t=c.term.toLowerCase();m.set(t,(m.get(t)?m.get(t)+', ':'')+s.title);}));this._ownIdx=m;this._ownIdxT=this.sets.length+':'+this.sets.reduce((a,s)=>a+(s.preset?0:s.cards.length),0);}return this._ownIdx.get(k)||'';},
 rdPick(k,on){const p=this.rd.pick;on?p.add(k):p.delete(k);const h=$('rd-pickn');if(h)h.textContent=`(${p.size}/${this.rd.test.vocab.length} đã chọn)`;const a=$('rd-askn');if(a)a.textContent=p.size;},
 rdPickAll(on){this.rd.pick=new Set(on?this.rd.test.vocab.map(v=>v.term.toLowerCase()):[]);this.renderReadResult();},
 rdSay(i){const v=this.rd.test.vocab[i];this.playCardAudio({id:'tmp',term:v.term,audio:v.audio||{}});},

 /* ================= Thêm vào học phần (IPA + âm thanh từ điển) ================= */
 async rdDict(term){
  const out={uk:'',us:'',audio:{}};if(/\s/.test(term.trim()))return out;
  try{const r=await fetchT(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term.toLowerCase())}`,7000);if(r.ok){const p=parseDictApi(await r.json());out.uk=p.uk;out.us=p.us;out.audio={...p.audio,checked:1};}else if(r.status===404)out.audio={checked:1};}catch(e){}
  return out;
 },
 async rdAddVocab(){
  const R=this.rd,T=R.test;if(R.adding)return;const words=T.vocab.filter(v=>R.pick.has(v.term.toLowerCase()));if(!words.length)return this.toast('Chưa chọn từ nào (tab “Từ vựng”)','error');
  let folder=R.folder==='__NEW__'?((($('rd-newfolder')||{}).value||R.newFolder||'Reading').trim()||'Reading'):R.folder;
  let set;if(R.setId==='__NEW__'||R.folder==='__NEW__'){const name=((($('rd-newname')||{}).value||R.newName||('Reading '+T.level+' – '+T.title)).trim()).slice(0,80);set=this.sets.find(s=>!s.preset&&s.title===name&&(s.folder||'')===folder);if(!set){set={id:uid('set'),preset:false,type:'topic',title:name,folder,category:'Reading',level:T.level,description:`Từ vựng từ bài đọc “${T.title}”`,bestMatchTime:null,cards:[]};this.sets.unshift(set);}}
  else set=this.sets.find(s=>s.id===R.setId);if(!set)return this.toast('Chưa chọn học phần','error');
  const have=new Set(set.cards.map(c=>c.term.toLowerCase()));const todo=words.filter(v=>!have.has(v.term.toLowerCase()));const skip=words.length-todo.length;
  const msg=$('rd-addmsg'),btn=$('rd-addbtn');R.adding=true;if(btn)btn.disabled=true;
  let done=0;const map=new Map();const q=[...todo];
  const work=async v=>{const k=v.term.toLowerCase();const loc=LOCAL_INDEX.get(k);const d=await this.rdDict(v.term);
   const pos=v.pos||(loc&&loc.pos)||'';
   map.set(v,normalizeCard({term:v.term,pos,ipaUK:(loc&&loc.ipaUK)||d.uk||v.ipaUK||'',ipaUS:(loc&&loc.ipaUS)||d.us||v.ipaUS||d.uk||'',definition:(pos?`[${pos.split(', ')[0]}] `:'')+v.vi,en:v.en?`${pos?`[${pos.split(', ')[0]}] `:''}${v.en}`:'',note:v.example||(loc&&loc.note)||'',audio:Object.keys(d.audio).length?d.audio:(v.audio||{}),variants:(loc&&loc.variants)||[],family:(loc&&loc.family)||{}}));
   done++;if(msg)msg.innerHTML=`<span class="text-brand-600"><i class="fa-solid fa-spinner fa-spin"></i> Đang lấy phiên âm & âm thanh từ từ điển… ${done}/${todo.length}</span>`;};
  await Promise.all([0,1,2,3].map(async()=>{while(q.length)await work(q.shift());}));
  todo.forEach(v=>{const c=map.get(v);if(c)set.cards.push(c);});
  set.updatedAt=Date.now();this.data.prefs.readTarget=set.id;this.data.prefs.readFolder=set.folder||'';R.folder=set.folder||'';R.setId=set.id;this.persist();R.adding=false;this._ownIdx=null;
  const noAudio=[...map.values()].filter(c=>!(c.audio&&(c.audio.uk||c.audio.us||c.audio.any))).length;
  this.rdRefreshAsk();const m2=$('rd-addmsg');
  if(m2)m2.innerHTML=`<span class="text-emerald-600"><i class="fa-solid fa-circle-check"></i> Đã thêm <b>${todo.length}</b> từ mới vào “${esc(set.title)}” (thư mục ${esc(set.folder||'Chưa phân loại')})${skip?`, bỏ qua ${skip} từ đã có`:''}.</span>${noAudio?` <span class="text-xs text-slate-500">(${noAudio} từ chưa có bản ghi từ điển sẽ dùng giọng đọc máy)</span>`:''} <button type="button" class="btn-soft text-xs py-1 ml-1" data-act="open-set" data-id="${esc(set.id)}">Học ngay →</button>`;
  this.toast(`Đã thêm ${todo.length} từ mới${skip?`, bỏ qua ${skip} từ đã có`:''}`,'success');
  if(R.tab==='vocab'){const y=window.scrollY;this.renderReadResult();window.scrollTo({top:y});}
 },

 /* ================= Xuất Word / PDF (bảng 2 cột) ================= */
 rdExport(kind){
  const R=this.rd,T=R.test,r=R.result;const pick=R.pick&&R.pick.size?T.vocab.filter(v=>R.pick.has(v.term.toLowerCase())):T.vocab;
  const ipa=v=>{const loc=LOCAL_INDEX.get(v.term.toLowerCase());return v.ipaUK||(loc&&loc.ipaUK)||v.ipaUS||'';};
  const full=!!this.data.prefs.readExportFull;const ans=T.groups.flatMap(g=>g.questions.map(q=>`${q.n}${qSpan(q)>1?'–'+(q.n+qSpan(q)-1):''}. ${this.rdAnsLabel(g,q)}`));
  const exVocab=pick.filter(v=>v.example);
  const extra=full?[{h:'Ví dụ trong bài'},...exVocab.map(v=>({runs:[{t:v.term+': ',b:true},{t:v.example,i:true}]})),{h:'Bài đọc: '+T.title},...T.paragraphs.map(p=>({runs:[{t:p.label+'  ',b:true},{t:p.text}]})),{h:'Đáp án'},{t:ans.join('   ')}]:[];
  const extraHtml=full?`<h2 style="font-size:13pt;margin:20px 0 6px">Ví dụ trong bài</h2>${exVocab.map(v=>`<p style="margin:0 0 4px;font-size:10.5pt"><b>${esc(v.term)}:</b> <i>${esc(v.example)}</i></p>`).join('')}<h2 style="font-size:13pt;margin:18px 0 6px">Bài đọc: ${esc(T.title)}</h2>${T.paragraphs.map(p=>`<p style="margin:0 0 8px;font-size:11pt"><b>${esc(p.label)}</b> ${esc(p.text)}</p>`).join('')}<h2 style="font-size:13pt;margin:16px 0 6px">Đáp án</h2><p style="font-size:10.5pt">${ans.map(esc).join(' &nbsp; ')}</p>`:'';
  this.exportTwoCol(kind,{title:`Từ vựng Reading: ${T.title}`,file:`LinhLam-Reading-${T.level}-${T.title}`,subtitle:`Cấp độ ${T.level} · ${T.topicTitle||''} · ${pick.length} từ · ${new Date(T.created||Date.now()).toLocaleDateString('vi-VN')}${r?` · Kết quả ${r.ok}/${r.n}`:''} · Linh&Lâm Vocab Studio`,head:['Tiếng Anh','Tiếng Việt'],rows:pick.map(v=>this.cardRow(v.term,v.pos,ipa(v),v.vi)),extra,extraHtml});
 },

 /* ================= Chọn văn bản: tô sáng (khi làm) / tra nghĩa (sau khi nộp) ================= */
 rdBindSelect(){
  if(this._rdSelBound)return;this._rdSelBound=true;
  const handler=()=>{clearTimeout(this._rdSelT);this._rdSelT=setTimeout(()=>this.rdOnSelect(),350);};
  document.addEventListener('selectionchange',handler);document.addEventListener('mouseup',handler);document.addEventListener('touchend',handler);
  document.addEventListener('mousedown',e=>{const p=$('rd-pop');if(p&&!p.contains(e.target)&&!(e.target.closest&&e.target.closest('#rd-passage')))this.rdHidePop();const h=$('rd-hlbtn');if(h&&!h.contains(e.target)&&!(e.target.closest&&e.target.closest('#rd-passage')))this.rdHideHl();});
 },
 rdSelInfo(){const sel=window.getSelection&&window.getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return null;const box=$('rd-passage');const node=sel.anchorNode;if(!box||!node)return null;const el=node.nodeType===3?node.parentNode:node;if(!box.contains(el))return null;const div=el.closest('[data-pi]');let rect=null;try{rect=sel.getRangeAt(0).getBoundingClientRect();}catch(e){}return{sel,text:sel.toString(),pi:div?parseInt(div.dataset.pi,10):-1,rect};},
 rdOnSelect(){
  if(this.view!=='reading'||!this.rd)return;const info=this.rdSelInfo();
  if(this.rd.screen==='test'){if(!info){return;}const t=info.text.replace(/\s+/g,' ').trim();if(t.length<2||t.length>300||info.pi<0||!this.rd.test.paragraphs[info.pi].text.includes(t))return;this.rdShowHlBtn(t,info.pi,info.rect);return;}
  if(this.rd.screen!=='result'||!info)return;
  let t=info.text.replace(/[“”"(),.;:!?]/g,' ').replace(/\s+/g,' ').trim().replace(/^['’-]+|['’-]+$/g,'');
  if(!t||t.length>40||!/^[a-z][a-z'’ -]*$/i.test(t)||t.split(' ').length>4)return;
  if(this._rdLast===t.toLowerCase()&&$('rd-pop'))return;this.rdLookupPop(t,info.rect);
 },
 rdShowHlBtn(t,pi,rect){this.rdHideHl();const b=document.createElement('button');b.id='rd-hlbtn';b.className='fixed z-50 btn-primary text-xs py-1.5 px-3 shadow-xl';b.innerHTML=`${ico('crayon','w-4 h-4')}Tô sáng`;
  if(rect&&rect.width){b.style.top=Math.max(70,rect.top-44)+'px';b.style.left=Math.max(8,Math.min(window.innerWidth-120,rect.left+rect.width/2-50))+'px';}else{b.style.bottom='5.5rem';b.style.right='1rem';}
  b.onmousedown=e=>e.preventDefault();b.onclick=()=>{const R=this.rd;R.hl=R.hl||[];if(!R.hl.some(x=>x.p===pi&&x.t===t))R.hl.push({p:pi,t});this.rdHideHl();try{getSelection().removeAllRanges();}catch(e){}this.rdPersistCur();const p=$('rd-passage');if(p){const d=document.createElement('div');d.innerHTML=this.rdPassageHtml(R.test,null,R.hl);p.replaceWith(d.querySelector('#rd-passage'));}};
  document.body.appendChild(b);},
 rdHideHl(){const b=$('rd-hlbtn');if(b)b.remove();},
 rdRemoveHl(pi,t){const R=this.rd;if(R.screen!=='test')return;R.hl=(R.hl||[]).filter(x=>!(x.p===pi&&x.t===t));this.rdPersistCur();const p=$('rd-passage');if(p){const d=document.createElement('div');d.innerHTML=this.rdPassageHtml(R.test,null,R.hl);p.replaceWith(d.querySelector('#rd-passage'));}},
 rdHidePop(){const p=$('rd-pop');if(p)p.remove();this._rdLast='';},
 rdLemmas(w){return rdLemmas(w);},
 async rdLookupPop(text,rect){
  this.rdHidePop();const key=text.toLowerCase();this._rdLast=key;const T=this.rd.test;
  const pop=document.createElement('div');pop.id='rd-pop';const mobile=window.innerWidth<640;
  pop.className=`fixed z-50 card shadow-2xl p-4 space-y-3 text-sm overflow-y-auto ${mobile?'inset-x-2 bottom-20 max-h-[60vh]':'w-[22rem] max-h-[70vh]'}`;
  if(!mobile&&rect&&rect.width){const top=rect.bottom+8+330>window.innerHeight?Math.max(8,rect.top-340):rect.bottom+8;pop.style.top=top+'px';pop.style.left=Math.max(8,Math.min(window.innerWidth-370,rect.left))+'px';}else if(!mobile){pop.style.top='5rem';pop.style.right='1rem';}
  pop.innerHTML=`<div class="flex items-center justify-between"><b class="text-lg">${esc(text)}</b><button type="button" class="btn-icon w-8 h-8" aria-label="Đóng" onclick="app.rdHidePop()"><i class="fa-solid fa-xmark"></i></button></div><p class="text-brand-600"><i class="fa-solid fa-spinner fa-spin"></i> Đang tra từ điển…</p>`;
  document.body.appendChild(pop);
  this._rdCache=this._rdCache||new Map();
  const cands=/\s/.test(text)?[key]:this.rdLemmas(text);const inVocab=T.vocab.find(v=>cands.includes(v.term.toLowerCase()));
  const pref=cands.find(x=>LOCAL_INDEX.has(x))||(inVocab&&inVocab.term.toLowerCase());const order=pref?[pref,...cands.filter(x=>x!==pref)]:cands;
  let res=null,used=order[0],firstVi=null;
  for(const w of order.slice(0,4)){let r=this._rdCache.get(w);if(!r){r=await lookupWord(w);this._rdCache.set(w,r);}if(r.groups.some(g=>g.en.length)||(LOCAL_INDEX.has(w)&&r.groups.length)){res=r;used=w;break;}if(!firstVi&&r.groups.some(g=>g.vi.length))firstVi=[r,w];if(!res){res=r;used=w;}}
  if(res&&!res.groups.some(g=>g.en.length)&&firstVi&&!LOCAL_INDEX.has(used)){res=firstVi[0];used=firstVi[1];}
  if(!$('rd-pop')||this._rdLast!==key)return;
  this._rdPopData={term:used,res,vocab:inVocab,surface:key};
  const groups=(res&&res.groups||[]).filter(g=>g.vi.length||g.en.length).map(g=>({...g}));
  if(inVocab&&!groups.some(g=>g.pos===inVocab.pos))groups.unshift({pos:inVocab.pos,vi:[inVocab.vi],en:inVocab.en?[{def:inVocab.en,ex:''}]:[]});
  const ipaB=(acc,ipa)=>ipa?`<button type="button" data-act="rd-pop-say" data-acc="${esc(acc)}" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white text-xs"><span class="font-bold opacity-60">${acc.toUpperCase()}</span><span class="ipa">${esc(ipa)}</span><i class="fa-solid fa-volume-high"></i></button>`:'';
  const already=T.vocab.some(v=>v.term.toLowerCase()===used);
  pop.innerHTML=`<div class="flex items-start justify-between gap-2"><div><b class="text-lg">${esc(used)}</b>${used!==key?`<span class="text-xs text-slate-500 ml-1">(trong bài: “${esc(text)}”)</span>`:''}</div><button type="button" class="btn-icon w-8 h-8 shrink-0" aria-label="Đóng" onclick="app.rdHidePop()"><i class="fa-solid fa-xmark"></i></button></div>
   <div class="flex flex-wrap gap-1.5">${ipaB('uk',res&&res.ipaUK)}${ipaB('us',res&&res.ipaUS)}${!(res&&(res.ipaUK||res.ipaUS))?`<button type="button" data-act="rd-pop-say" class="btn-soft text-xs py-1"><i class="fa-solid fa-volume-high"></i>Nghe</button>`:''}</div>
   ${inVocab?`<div class="rounded-lg bg-brand-500/10 p-2 text-xs"><b>Nghĩa trong bài:</b> ${inVocab.pos?`<span class="chip ${posColor(inVocab.pos)} mr-1">${esc(inVocab.pos)}</span>`:''}${esc(inVocab.vi)}</div>`:''}
   ${groups.length?groups.map(g=>`<div class="space-y-1"><div class="flex items-start gap-2"><span class="chip ${posColor(g.pos)} shrink-0">${esc(POS_LABEL[g.pos]||g.pos||'—')}</span><b>${esc(g.vi.join(', '))}</b></div>${g.en.slice(0,3).map(e=>`<p class="text-xs text-slate-500 pl-1">• ${esc(e.def)}${e.ex?` <i>“${esc(e.ex)}”</i>`:''}</p>`).join('')}</div>`).join(''):`<p class="text-slate-500">Chưa tìm thấy nghĩa trong từ điển mở — mở Cambridge/Oxford bên dưới.</p>`}
   <div class="flex flex-wrap gap-3 text-xs"><a class="text-brand-600 hover:underline" target="_blank" rel="noopener noreferrer" href="${esc(safeHttpUrl(cambridgeUrl(used)))}">Cambridge Anh–Việt ↗</a><a class="text-brand-600 hover:underline" target="_blank" rel="noopener noreferrer" href="${esc(safeHttpUrl(oxfordUrl(used)))}">Oxford ↗</a></div>
   ${already?`<p class="text-xs text-emerald-600"><i class="fa-solid fa-circle-check"></i> Đã có trong bộ từ của bài</p>`:`<button type="button" class="btn-primary w-full text-xs" onclick="app.rdPopAdd()">${ico('plus','w-4 h-4')}Thêm vào bộ từ của bài</button>`}
   ${res&&res.source&&res.source.length?`<p class="text-[10px] text-slate-400">Nguồn: ${esc(res.source.join(' · '))}</p>`:''}`;
 },
 rdPopSay(acc){const d=this._rdPopData;if(!d)return;this.playCardAudio({id:'tmp',term:d.term,audio:(d.res&&d.res.audio)||{}},acc||this.accent);},
 rdPopAdd(){const d=this._rdPopData;if(!d)return;const T=this.rd.test;const res=d.res||{groups:[]};const g=res.groups.find(x=>x.vi.length)||res.groups[0]||{pos:'',vi:[],en:[]};
  const re=new RegExp('\\b'+escRe(d.surface||d.term)+'\\b','i');const sent=(T.paragraphs.map(p=>p.text).join(' ').match(/[^.!?]+[.!?]/g)||[]).find(s=>re.test(s))||'';
  T.vocab.push({term:d.term,pos:(posFromLookup(res).split(',')[0]||g.pos||'').trim(),ipaUK:res.ipaUK||'',ipaUS:res.ipaUS||'',vi:(g.vi.slice(0,3).join(', ')||defFromLookup(res).replace(/\[[^\]]*\]\s*/g,'').split(';')[0]),en:(g.en[0]&&g.en[0].def)||'',example:sent.trim(),cefr:'',added:true,audio:res.audio||{}});
  this.rd.pick.add(d.term.toLowerCase());this.rdSaveTest();
  this.rdHidePop();this.toast(`Đã thêm “${d.term}” vào bộ từ của bài`,'success');const y=window.scrollY;this.renderReadResult();window.scrollTo({top:y});}
});

/* =====================================================================
 * v9: “Gemini của tôi” — dùng trực tiếp tài khoản Gemini (gói Pro) trên
 *     gemini.google.com, không cần API key: app soạn sẵn câu lệnh → mở Gemini
 *     → người dùng dán câu trả lời về → app tự xử lý (tra từ, trò chuyện,
 *     tạo đề Reading, gợi ý kế hoạch).
 * ===================================================================== */
const GEMINI_WEB='https://gemini.google.com/app';
const BASE_IPAROW6=app.ipaRowHtml,BASE_BUILDCLOZE6=app.buildCloze,BASE_PLAYAUDIO6=app.playCardAudio,BASE_INITSPEAK6=app.initSpeak,BASE_ADVICE6=app.aiPlanAdvice,BASE_GEMCALL6=app.geminiCall,BASE_PROVIDER6=app.aiProvider,BASE_LOOKUP6=app.aiLookup,BASE_AIASK6=app.aiAsk,BASE_AIJSON6=app.aiJSON,BASE_SETTINGS6=app.openSettings;
function copyTextSync(t){
 try{if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t);return true;}}catch(e){}
 try{const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;top:-1000px;opacity:0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok;}catch(e){return false;}
}

const GEM_OK=n=>!/(tts|audio|image|imagen|live|embed|vision|aqa|robotics|computer|native|thinking-exp|learnlm|veo|nano)/i.test(n)&&(/^gemini-(\d+(?:\.\d+)?)-(flash|flash-lite|pro)(-latest|-\d{3}|-preview(?:-\d{2}-\d{2}|-\d{4}(?:-\d{2})?)?)?$/.test(n)||/^gemini-(flash|flash-lite|pro)-latest$/.test(n)||/^gemma-3-(27b|12b)-it$/.test(n));
const gemRank=n=>{const v=(n.match(/gemini-(\d+(?:\.\d+)?)/)||[0,0])[1]*1;const pre=/preview|exp/.test(n);let r=/flash-lite/.test(n)?600:/flash/.test(n)?1000:/pro/.test(n)?100:0;if(/^gemini-flash-latest$/.test(n))r=1000+v;if(/^gemini-flash-lite-latest$/.test(n))r=600;return r+v*10-(pre?300:0)-(/-latest$/.test(n)&&v?5:0);};
const sleepMs=ms=>new Promise(r=>setTimeout(r,ms));
Object.assign(app,{
 ipaRowHtml(c,center=true){
  if(isFormula(c.term)){return c.note?`<div class="flex flex-col ${center?'items-center':''} gap-2"><p class="text-base italic text-slate-600 dark:text-slate-300">“${esc(c.note)}”</p><div class="flex flex-wrap gap-2 ${center?'justify-center':''}"><button type="button" data-act="say-note" data-id="${esc(c.id)}" data-stop="1" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white transition text-sm"><i class="fa-solid fa-volume-high text-xs"></i> Nghe câu ví dụ</button><button type="button" data-act="say-slow" data-id="${esc(c.id)}" data-stop="1" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white transition text-xs font-semibold">${ico('slow','w-5 h-5')}Chậm</button></div></div>`:'';}
  if(!c.ipaUK&&!c.ipaUS){return`<div class="flex flex-wrap ${center?'justify-center':''} gap-2"><button type="button" data-act="say" data-id="${esc(c.id)}" data-acc="uk" data-stop="1" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white transition text-sm"><span class="text-[10px] font-bold opacity-60">UK</span> Nghe <i class="fa-solid fa-volume-high text-xs"></i></button><button type="button" data-act="say" data-id="${esc(c.id)}" data-acc="us" data-stop="1" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white transition text-sm"><span class="text-[10px] font-bold opacity-60">US</span> Nghe <i class="fa-solid fa-volume-high text-xs"></i></button><button type="button" data-act="say-slow" data-id="${esc(c.id)}" data-stop="1" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-brand-600 hover:text-white transition text-xs font-semibold">${ico('slow','w-5 h-5')}Chậm</button></div>`;}
  return BASE_IPAROW6.call(this,c,center);
 },
 buildCloze(c,all,mode){if(isFormula(c.term)){if(mode==='pos'||!c.note)return null;const others=shuffle(all.filter(x=>x.id!==c.id&&isFormula(x.term))).slice(0,3).map(x=>x.term);if(others.length<1)return null;return{card:c,answer:c.term,sentence:c.note,label:'Câu này dùng cấu trúc nào?',hint:'đọc kỹ câu rồi chọn công thức đúng',why:`Cấu trúc: <b>${esc(c.term)}</b> — ${esc(plainDef(c.definition))}`,options:shuffle([c.term,...others])};}return BASE_BUILDCLOZE6.call(this,c,all,mode);},
 playCardAudio(c,acc,slow){if(c&&isFormula(c.term))return this.tts(c.note||c.term.replace(/\b(S|O|V|N)\b|[+]/g,' '),acc||this.accent,slow?0.65:undefined);return BASE_PLAYAUDIO6.call(this,c,acc,slow);},
 initSpeak(){const s=this.getCurrentSet();const ok=s.cards.filter(c=>!isFormula(c.term));if(!ok.length){$('mode-body').innerHTML=`<div class="max-w-2xl mx-auto card p-8 text-center text-slate-500 space-y-3">${ico('speak','w-12 h-12 mx-auto')}<p>Bộ này là <b>công thức ngữ pháp</b> nên không chấm phát âm từng mục được.</p><p>Hãy nghe câu ví dụ trong <b>Thẻ ghi nhớ</b> và luyện đọc theo.</p></div>`;this.spk=null;return;}this.spk={list:shuffle(ok),i:0,result:null,session:[]};this.renderSpeak();},
 /* Gọi mạng có giới hạn thời gian + nhớ cách kết nối chạy được */
 async gemFetch(path,body){
  const key=this.gemKey();const base='https://generativelanguage.googleapis.com/v1beta/'+path;const sep=base.includes('?')?'&':'?';const q=base+sep+'key='+encodeURIComponent(key);
  const variants=body?[[base,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body}],[q,{method:'POST',headers:{'Content-Type':'application/json'},body}],[q,{method:'POST',body}]]:[[q,{}],[base,{headers:{'x-goog-api-key':key}}]];
  const pref=body?this._gemVarPost:this._gemVarGet;const order=pref!=null?[pref,...variants.map((_,i)=>i).filter(i=>i!==pref)]:variants.map((_,i)=>i);
  const ms=this._gemTO||(body?(body.length>3000?180000:60000):12000);let last;
  for(const i of order){const ctl=typeof AbortController!=='undefined'?new AbortController():null;const t=ctl?setTimeout(()=>ctl.abort(),ms):null;
   try{const r=await fetch(variants[i][0],Object.assign({},variants[i][1],ctl?{signal:ctl.signal}:{}));if(body)this._gemVarPost=i;else this._gemVarGet=i;return r;}
   catch(e){if(e&&e.name==='AbortError'){throw Object.assign(new Error('Gemini phản hồi quá chậm'),{status:504,timeout:true});}last=e;}
   finally{if(t)clearTimeout(t);}}
  const err=new Error(GEM_NET_MSG);err.net=true;err.cause=last;throw err;
 },
 async saveGemini(){
  const msg=$('gem-msg');const k=cleanKey(($('set-gkey')||{}).value);const say=(h,c='text-brand-600')=>{const m=$('gem-msg');if(m)m.innerHTML=`<span class="${c}">${h}</span>`;};
  if(!k)return say('Hãy dán Gemini API key.','text-rose-600');
  if(typeof FIREBASE_CONFIG!=='undefined'&&FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey===k)return say('Đây là apiKey của Firebase (đồng bộ), không phải key Gemini. Hãy tạo key tại aistudio.google.com/apikey.','text-rose-600');
  if(this._gemSaving)return;this._gemSaving=true;const btn=document.querySelector('#set-ai button[onclick="app.saveGemini()"]');if(btn)btn.disabled=true;
  try{localStorage.setItem(GEM_KEY_STORE,k);}catch(e){}this._gemVarPost=this._gemVarGet=null;
  const sel=($('set-gmodel')||{}).value;if(['auto','flash','lite','pro'].includes(sel))this.data.prefs.geminiChoice=sel;
  const prev=this.data.prefs.aiProvider;const t0=Date.now();
  try{
   say('<i class="fa-solid fa-spinner fa-spin"></i> Bước 1/2: kiểm tra key…');
   let ms=null;try{this._gemTO=10000;ms=await this.listGeminiModels();}catch(e){if(/không hợp lệ/.test(e.message)){try{localStorage.removeItem(GEM_KEY_STORE);}catch(x){}return say(`${esc(e.message)} Hãy sao chép lại key từ aistudio.google.com/apikey.`,'text-rose-600');}if(e.net){const test=`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(k)}`;const m=$('gem-msg');if(m)m.innerHTML=`<div class="text-rose-600 space-y-1.5"><p>${esc(e.message)}</p><p class="text-slate-500">Kiểm tra nhanh: <a class="underline text-brand-600" target="_blank" rel="noopener noreferrer" href="${esc(safeHttpUrl(test))}">mở link này</a>. Thấy chữ <code>"models"</code> = key & mạng ổn → nguyên nhân là tiện ích chặn trong trình duyệt.</p></div>`;return;}}
   if(ms&&ms.length)this.data.prefs.geminiModels=ms;
   this.data.prefs.aiProvider='gemini';this.save();
   say(`<i class="fa-solid fa-circle-check"></i> Key hợp lệ & đã lưu. <i class="fa-solid fa-spinner fa-spin"></i> Bước 2/2: thử trả lời…`,'text-emerald-600');
   this._gemTO=10000;this._gemProgress=(m,i)=>say(`<i class="fa-solid fa-circle-check"></i> Key hợp lệ & đã lưu. <i class="fa-solid fa-spinner fa-spin"></i> Bước 2/2: thử mô hình ${esc(m)}${i?` (lần ${i+1})`:''}…`,'text-emerald-600');
   const r=await this.geminiCall({contents:[{role:'user',parts:[{text:'Reply with exactly: OK'}]}],maxTries:3});
   const sec=((Date.now()-t0)/1000).toFixed(1);this._gemProgress=null;this._gemTO=null;
   this.openSettings('ai');say(`<i class="fa-solid fa-circle-check"></i> Key hoạt động · mô hình ${esc(this.data.prefs.geminiModel)} · ${sec} giây (${esc((r.text||'').trim().slice(0,8))})`,'text-emerald-600');
  }catch(e){
   if(e.status===400||e.status===401||e.status===403){this.data.prefs.aiProvider=prev;this.save();return say(esc(e.message),'text-rose-600');}
   say(`<i class="fa-solid fa-circle-check"></i> Key hợp lệ & đã lưu. ${e.timeout||e.kind==='busy'?'Gemini đang bận nên trả lời chậm — app sẽ tự thử lại/đổi mô hình khi bạn dùng.':esc(e.message)}`,'text-amber-600');
  }finally{this._gemSaving=false;this._gemProgress=null;this._gemTO=null;const b2=document.querySelector('#set-ai button[onclick="app.saveGemini()"]');if(b2)b2.disabled=false;}
 },
 async aiPlanAdvice(){if(!this.data.prefs.plan||!$('plan-ai')){this.toast('Hãy tạo và lưu kế hoạch trước, rồi nhờ AI gợi ý','error');if(this.view!=='plan')this.go('plan');return;}return BASE_ADVICE6.call(this);},
 async listGeminiModels(){
  const r=await this.gemFetch('models?pageSize=200');const js=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(/API key not valid|API_KEY_INVALID/i.test(JSON.stringify(js))?'Gemini API key không hợp lệ.':'Không đọc được danh sách mô hình ('+r.status+').');
  const ms=(js.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace(/^models\//,'')).filter(GEM_OK);
  return[...new Set(ms)].sort((a,b)=>gemRank(b)-gemRank(a));
 },
 gemFallbacks(cur,tried){const list=[...(this.data.prefs.geminiModels||[]),'gemini-2.5-flash','gemini-2.5-flash-lite','gemini-2.0-flash','gemini-1.5-flash','gemma-3-27b-it'].filter(n=>!/pro/.test(n));return[...new Set(list)].filter(n=>n!==cur&&!tried.has(n));},
 gemCat(n){return/flash-lite/.test(n)?'lite':/flash/.test(n)?'flash':/pro/.test(n)?'pro':'other';},
 gemPick(skip){
  const priority=['gemini-2.5-flash','gemini-2.5-flash-lite','gemini-2.0-flash','gemini-2.0-flash-lite','gemini-1.5-flash','gemini-flash-latest','gemini-flash-lite-latest','gemma-3-27b-it','gemma-3-12b-it'];
  const fromApi=(this.data.prefs.geminiModels||[]).filter(GEM_OK);
  const list=[...new Set([...priority,...fromApi])];
  return list.find(n=>!(skip&&skip.has(n)))||null;
 },
 gemBad(){return{};},
 gemMarkBad(){},
 async callModelDirect(model,opts){
  const isGemma=/^gemma/i.test(model);
  let {system,contents,tools,json,temperature=0.3}=opts||{};
  if(isGemma){
   tools=null;
   if(system&&contents&&contents.length){
    contents=contents.map((c,idx)=>idx===0?{role:c.role,parts:[{text:`[System Instructions]\n${system}\n\n[User]\n`+((c.parts&&c.parts[0]&&c.parts[0].text)||'')}]}:c);
    system=null;
   }
   json=false;
  }
  const body={contents,generationConfig:{temperature,...(json?{responseMimeType:'application/json'}:{})}};
  if(system)body.systemInstruction={parts:[{text:system}]};
  if(tools)body.tools=tools;
  const r=await this.gemFetch(`models/${encodeURIComponent(model)}:generateContent`,JSON.stringify(body));
  const js=await r.json().catch(()=>({}));
  if(!r.ok){
   const msg=(js.error&&js.error.message)||r.statusText||'';
   throw Object.assign(new Error(msg),{status:r.status,raw:msg,details:(js.error&&js.error.details)||[],model});
  }
  const cand=(js.candidates||[])[0];
  if(!cand)throw new Error('Gemini không trả lời — thử lại.');
  const text=((cand.content&&cand.content.parts)||[]).filter(p=>p.text&&!p.thought).map(p=>p.text).join('');
  const src=[];
  const gm=cand.groundingMetadata||cand.grounding_metadata;
  ((gm&&(gm.groundingChunks||gm.grounding_chunks))||[]).forEach(ch=>{const w=ch.web;if(w&&w.uri)src.push({url:w.uri,title:w.title||w.uri});});
  const um=cand.urlContextMetadata||cand.url_context_metadata;
  ((um&&(um.urlMetadata||um.url_metadata))||[]).forEach(m=>{const u=m.retrievedUrl||m.retrieved_url;const st=String(m.urlRetrievalStatus||m.url_retrieval_status||'');if(u&&/SUCCESS/i.test(st))src.push({url:u,title:u,ctx:true});});
  return{text,sources:src};
 },
 async geminiCall(opts){
  try{localStorage.removeItem('linhlam_gem_bad');}catch(e){}
  if(!this.gemKey())throw new Error('Chưa có Gemini API key — mở Cài đặt để thêm.');
  const tried=new Set();let last=null;
  const maxT=(opts&&opts.maxTries)||9;
  const hasAudio=((opts&&opts.contents)||[]).some(c=>(c.parts||[]).some(p=>p.inlineData));
  for(let i=0;i<maxT;i++){
   const model=this.gemPick(tried);if(!model)break;
   if(hasAudio&&/^gemma/i.test(model)){tried.add(model);continue;}
   this.data.prefs.geminiModel=model;if(this._gemProgress)this._gemProgress(model,i);
   try{
    const r=await this.callModelDirect(model,opts);
    this.save();return r;
   }catch(e){
    last=e;
    if(opts&&opts.tools&&(e.status===400||e.status===429)){
     try{
      const r2=await this.callModelDirect(model,Object.assign({},opts,{tools:null}));
      this.save();return r2;
     }catch(e2){last=e2;}
    }
    if(opts&&opts.json&&last.status===400){
     try{
      const r3=await this.callModelDirect(model,Object.assign({},opts,{tools:null,json:false}));
      this.save();return r3;
     }catch(e3){last=e3;}
    }
    tried.add(model);
    if(last.status===401||/API_KEY_INVALID|API key not valid/i.test(last.raw||''))break;
   }
  }
  throw new Error((last&&last.raw)||'Không gọi được Gemini — hãy kiểm tra lại API key trong Cài đặt.');
 },
 aiProvider(){
  const p=this.data.prefs.aiProvider;
  if(p==='bridge')return'bridge';
  if(p==='claude'&&this.aiKey())return'claude';
  if(this.gemKey())return'gemini';
  if(this.aiKey())return'claude';
  return'';
 },
 hasAI(){return!!this.aiProvider();},
 aiLabel(){
  const p=this.aiProvider();
  if(p==='gemini')return`Gemini (${this.data.prefs.geminiModel||GEM_DEFAULT})`;
  if(p==='claude')return`Claude (${migrateAiModel(this.data.prefs.aiModel)})`;
  if(p==='bridge')return'Gemini của bạn (thủ công)';
  return'Chưa kết nối AI';
 },
 quickSaveGemKey(inpId,cb){
  const el=$(inpId);if(!el)return;const k=cleanKey(el.value);
  if(!k){this.toast('Hãy dán Gemini API key (bắt đầu bằng AIza...)','error');return;}
  if(typeof FIREBASE_CONFIG!=='undefined'&&FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey===k){this.toast('Đây là key Firebase, hãy lấy Gemini key tại aistudio.google.com/apikey','error');return;}
  try{localStorage.setItem(GEM_KEY_STORE,k);}catch(e){}
  this.data.prefs.aiProvider='gemini';this.save();
  this.toast('Đã kết nối Gemini trực tiếp trên web!','success');
  if(cb)cb();else this.renderAI();
 },

 /* ---------- Cầu nối: sao chép câu lệnh → Gemini → dán kết quả ---------- */
 bridgeAsk(prompt,opt={}){
  return new Promise((res,rej)=>{
   if(this._br){try{this._br.rej(Object.assign(new Error('Đã hủy'),{cancel:true}));}catch(e){}}
   this._br={res,rej,prompt,opt,copied:false};this.renderBridge();
  });
 },
 renderBridge(){
  const B=this._br;let root=$('bridge-root');if(!B){if(root)root.remove();return;}
  if(!root){root=document.createElement('div');root.id='bridge-root';document.body.appendChild(root);}
  const o=B.opt;
  root.innerHTML=`<div class="modal-wrap z-[80]" role="dialog" aria-modal="true" aria-label="${esc(o.title||'Hỏi Gemini của bạn')}"><div class="modal-box sm:max-w-xl">
   <div class="modal-head"><h2 class="font-bold text-lg flex items-center gap-2">${ico('ai','w-7 h-7')}${esc(o.title||'Hỏi Gemini của bạn')}</h2><button type="button" class="btn-icon" aria-label="Đóng hộp thoại" onclick="app.bridgeCancel()"><i class="fa-solid fa-xmark"></i></button></div>
   <div class="modal-body space-y-4 text-sm">
    <p class="text-slate-500">Dùng tài khoản <b>Gemini (gói Pro)</b> của bạn trên gemini.google.com — không cần API key.${o.hint?' '+esc(o.hint):''}</p>
    <div class="rounded-xl border-2 ${B.copied?'border-emerald-400 bg-emerald-500/5':'border-brand-400 bg-brand-500/5'} p-3 space-y-2">
     <p class="font-semibold">Bước 1 · Gửi câu lệnh cho Gemini</p>
     <button class="btn-primary w-full" onclick="app.bridgeOpen()">${ico('clipboard','w-5 h-5')}${B.copied?'Đã sao chép — mở lại Gemini':'Sao chép câu lệnh & mở Gemini'}</button>
     <p class="text-xs text-slate-500">Trong Gemini: dán (Ctrl+V · trên điện thoại nhấn giữ → Dán) rồi gửi. ${o.json?'Nên chọn chế độ <b>Pro</b> (suy luận sâu) để đề chất lượng hơn.':''}</p>
     <details><summary class="cursor-pointer text-xs text-brand-600">Xem / tự sao chép câu lệnh</summary><textarea readonly rows="5" class="input font-mono text-[11px] mt-1.5" onclick="this.select()">${esc(B.prompt)}</textarea></details>
    </div>
    <div class="rounded-xl border-2 border-slate-200 dark:border-ink-line p-3 space-y-2">
     <p class="font-semibold">Bước 2 · Dán câu trả lời của Gemini vào đây</p>
     <p class="text-xs text-slate-500">Khi Gemini trả lời xong, bấm nút <b>Sao chép</b> ${o.json?'ở góc trên khung <b>JSON</b>':'(biểu tượng 2 tờ giấy) dưới câu trả lời'}, rồi quay lại app.</p>
     <textarea id="br-ans" rows="${o.json?6:5}" class="input ${o.json?'font-mono text-[11px]':''}" placeholder="${o.json?'{ \"title\": … }':'Câu trả lời của Gemini…'}"></textarea>
     <div class="flex flex-wrap gap-2"><button class="btn-soft" onclick="app.bridgePaste()">${ico('clipboard','w-5 h-5')}Dán từ bộ nhớ tạm</button><button class="btn-primary flex-1" onclick="app.bridgeSubmit()">${ico('check','w-5 h-5')}Dùng câu trả lời này</button></div>
     <p id="br-msg" class="text-xs text-rose-600"></p>
    </div>
    ${o.alt?`<p class="text-[11px] text-slate-400">${o.alt}</p>`:''}
   </div></div></div>`;
 },
 bridgeOpen(){const B=this._br;if(!B)return;const ok=copyTextSync(B.prompt);B.copied=true;
  let w=null;try{w=window.open(GEMINI_WEB,'_blank');if(w)try{w.opener=null;}catch(e){}}catch(e){}
  this.renderBridge();this.toast(ok?'Đã sao chép câu lệnh — dán vào Gemini rồi gửi':'Không tự sao chép được — mở “Xem câu lệnh” để sao chép thủ công',ok?'success':'error');
  if(!w)this.toast('Trình duyệt chặn mở tab mới — hãy tự mở gemini.google.com');},
 async bridgePaste(){const ta=$('br-ans');try{const t=await navigator.clipboard.readText();if(t){ta.value=t;return;}}catch(e){}ta.focus();this.toast('Hãy nhấn giữ vào ô rồi chọn “Dán”');},
 bridgeSubmit(){const B=this._br;if(!B)return;const t=($('br-ans').value||'').trim();const m=$('br-msg');
  if(!t){m.textContent='Chưa có câu trả lời — hãy dán câu trả lời của Gemini.';return;}
  if(t===B.prompt.trim()){m.textContent='Đây là câu lệnh bạn vừa sao chép, chưa phải câu trả lời của Gemini.';return;}
  if(B.opt.json){try{this.parseLooseJSON(t);}catch(e){m.textContent='Chưa đọc được JSON — hãy bấm nút Sao chép ở góc khung code của Gemini (đừng bôi đen tay), rồi dán lại.';return;}}
  this._br=null;this.renderBridge();B.res(t);},
 bridgeCancel(){const B=this._br;this._br=null;this.renderBridge();if(B)B.rej(Object.assign(new Error('Đã hủy'),{cancel:true}));},
 parseLooseJSON(text){const t=jsonRepair(text);try{return JSON.parse(t);}catch(e){}const m=String(text).match(/```(?:json)?\s*([\s\S]*?)```/i);if(m){try{return JSON.parse(jsonRepair(m[1]));}catch(e){}}const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a>=0&&b>a)return JSON.parse(jsonRepair(t.slice(a,b+1)));throw new Error('JSON');},

 /* ---------- Điều hướng các tính năng AI qua cầu nối ---------- */
 async aiAsk(system,user,maxTokens){if(this.aiProvider()!=='bridge')return BASE_AIASK6.call(this,system,user,maxTokens);
  return this.bridgeAsk(`${system}\n\n---\n${user}\n\n(Trả lời bằng tiếng Việt, ngắn gọn, dùng gạch đầu dòng.)`,{title:'Gợi ý từ Gemini của bạn'});},
 async aiJSON(system,user,maxTokens){if(this.aiProvider()!=='bridge')return BASE_AIJSON6.call(this,system,user,maxTokens);
  const t=await this.bridgeAsk(`${system}\n\n${user}\n\nIMPORTANT: reply with ONLY ONE fenced code block \`\`\`json … \`\`\` containing valid JSON (no comments, no text before or after it). Do not use any tool or canvas.`,{title:'Tạo đề Reading bằng Gemini của bạn',json:true,hint:'Gemini sẽ soạn đề dưới dạng JSON, app tự chuyển thành bài thi.'});
  try{return this.parseLooseJSON(t);}catch(e){throw new Error('Không đọc được đề từ câu trả lời — hãy thử lại và dán đúng khung JSON.');}},
 bridgeChat(sys,msgs){const hist=msgs.slice(-9,-1).map(m=>(m.role==='user'?'Học viên: ':'Trợ lý: ')+m.text).join('\n\n');const last=msgs[msgs.length-1].text;
  return this.bridgeAsk(`${sys}\n\n${hist?`Đoạn hội thoại trước:\n${hist}\n\n`:''}Học viên: ${last}\n\nHãy trả lời với vai trò Trợ lý (tiếng Việt, ngắn gọn; nếu dẫn nghĩa/IPA từ từ điển, ghi link Cambridge hoặc Oxford).`,{title:'Trợ lý — Gemini của bạn',alt:'Mẹo: bạn cũng có thể tiếp tục trò chuyện ngay trong Gemini — app chỉ lưu những câu bạn dán về.'});},
 aiLookup(where){if(this.aiProvider()!=='bridge')return BASE_LOOKUP6.call(this,where);return this.bridgeLookup(where);},
 async bridgeLookup(where){
  const q=($('ai-q-'+where)||{}).value;if(!q||!q.trim()||this.aiBusy)return;const query=q.trim();const out=$('ai-out-'+where);
  this.aiBusy=true;out.innerHTML=`<div class="card p-4 text-sm text-brand-600"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Đang chờ câu trả lời từ Gemini của bạn cho “${esc(query)}”…</div>`;
  const single=/^[a-z][a-z' -]{0,40}$/i.test(query)&&query.split(/\s+/).length<=4;
  const urls=single?[cambridgeUrl(query),oxfordUrl(query)]:[];
  const sys=this.AI_SYS.replace('Always call the web_search tool first.','Use Google Search / open these dictionary pages to verify every fact.').replace('"sources":["exact dictionary page URLs you used"]','"sources":["the exact Cambridge/Oxford page URLs you used"]');
  try{
   const t=await this.bridgeAsk(`${sys}\n\n---\n${single?`Tra từ/cụm từ: "${query}". Trang cần đọc:\n${urls.join('\n')}`:query}\n\nNhớ kết thúc bằng đúng một khung \`\`\`json như mô tả.`,{title:`Tra “${query}” bằng Gemini của bạn`,hint:'Gemini sẽ đọc Cambridge/Oxford và trả về nghĩa kèm nguồn.'});
   let text=t,data=null;const m=t.match(/```json\s*([\s\S]*?)```/i)||t.match(/(\{[\s\S]*"term"[\s\S]*\})\s*$/);if(m){try{data=JSON.parse(jsonRepair(m[1]));}catch(e){}text=t.replace(m[0],'').trim();}
   const found=new Set([...(t.match(/https?:\/\/[^\s)\]"'<>]+/g)||[]),...((data&&data.sources)||[])].map(u=>safeHttpUrl(String(u).replace(/[.,;]+$/,''))).filter(u=>isAllowedDictUrl(u)));
   const sources=[...found].slice(0,5).map(u=>[u,/cambridge/.test(u)?'Cambridge Dictionary — '+(data&&data.term||query):'Oxford Learner’s Dictionaries — '+(data&&data.term||query)]);
   this.aiLast={where,query,text,data,sources,provider:'Gemini của bạn'};
   const h=this.data.prefs.aiHistory||[];this.data.prefs.aiHistory=[query,...h.filter(x=>x!==query)].slice(0,12);this.save();
   out.innerHTML=this.aiResultHtml(this.aiLast,where);
  }catch(e){out.innerHTML=e&&e.cancel?'':`<div class="rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 p-3 text-sm">${esc(e.message)}</div>`;}
  finally{this.aiBusy=false;}
 },

 /* ---------- Cài đặt: chọn cách kết nối ---------- */
 setAiProvider(p){this.data.prefs.aiProvider=p;if(p==='bridge')this.data.prefs.bridgeOff=false;this.save();this.openSettings('ai');if(this.view==='ai')this.renderAI();if(this.view==='reading')this.renderReading();if(this.view==='plan')this.renderPlan();},
 openSettings(section){
  BASE_SETTINGS6.call(this,section);const sec=$('set-ai');if(!sec)return;const prov=this.aiProvider();const gk=this.gemKey(),ck=this.aiKey();
  const chip=sec.querySelector('.chip');if(chip)chip.textContent='Đang dùng '+this.aiLabel();
  const box=document.createElement('div');box.className='space-y-2';
  const opt=(v,title,desc,ok)=>`<button type="button" data-act="set-ai-provider" data-v="${esc(v)}" class="w-full text-left rounded-xl border-2 p-3 transition ${prov===v?'border-brand-600 bg-brand-500/5':'border-slate-200 dark:border-ink-line hover:border-brand-300'}"><div class="flex items-center gap-2"><span class="w-4 h-4 rounded-full border-2 ${prov===v?'border-brand-600 bg-brand-600':'border-slate-300'}"></span><b class="text-sm">${title}</b>${ok===false?'<span class="chip bg-amber-500/15 text-amber-700 text-[10px]">cần key</span>':''}</div><p class="text-xs text-slate-500 mt-1 pl-6">${desc}</p></button>`;
  box.innerHTML=`<p class="label">Cách kết nối AI</p>
   ${opt('gemini','Trò chuyện & Tra cứu Gemini trực tiếp trên web (Khuyên dùng)','Trò chuyện với trợ lý Gemini, tra từ điển Oxford/Cambridge, tạo đề Reading và chấm phát âm AI ngay trong trang web này (dùng Gemini API key tại aistudio.google.com/apikey).',!!gk)}
   ${opt('bridge','Mở qua trang gemini.google.com (Thủ công — sao chép/dán)','App soạn sẵn câu lệnh → mở tab gemini.google.com → bạn dán câu trả lời về.')}`;
  const head=sec.firstElementChild;head.after(box);
  const sm=sec.querySelector('#set-gmodel');if(sm){const ch=this.data.prefs.geminiChoice||'auto';const cur=this.data.prefs.geminiModel;sm.innerHTML=[['auto','Tự động (khuyên dùng) — nhanh, tự đổi khi bận'],['flash','Flash — nhanh, nhiều lượt miễn phí'],['lite','Flash-Lite — nhanh nhất, nhiều lượt nhất'],['pro','Pro — thông minh hơn nhưng rất ít lượt miễn phí']].map(([v,l])=>`<option value="${v}" ${v===ch?'selected':''}>${l}</option>`).join('');sm.onchange=()=>{this.data.prefs.geminiChoice=sm.value;this.save();};const lab=sm.previousElementSibling;if(lab)lab.textContent='Chế độ mô hình';if(cur&&this.gemKey()){const n=document.createElement('p');n.className='text-[11px] text-slate-400';n.textContent='Đang dùng: '+cur;sm.after(n);}}
  [...sec.querySelectorAll('label')].forEach(l=>{if(/Ưu tiên dùng/.test(l.textContent))l.remove();});
  if(prov==='bridge'){const g=sec.querySelector('#set-gkey');if(g){const card=g.closest('.rounded-xl');if(card){const d=document.createElement('details');d.className='rounded-xl bg-slate-50 dark:bg-white/5 p-3';d.innerHTML='<summary class="cursor-pointer text-sm font-semibold">Gemini API key (tùy chọn — để tự động & chấm phát âm AI)</summary>';card.classList.remove('bg-slate-50','dark:bg-white/5','p-3');card.classList.add('mt-2');card.replaceWith(d);d.appendChild(card);}}}
 }
});


/* =====================================================================
 * SỔ ÔN 7 NGÀY ĐỘNG — Rolling 7-Day Notebook (giờ Việt Nam)
 * Tự động neo theo prefs.lessonStart (mặc định Thứ 2 tuần hiện tại khi chưa
 * thiết lập hoặc chu kỳ cũ đã hết hạn), luôn sẵn sàng mỗi ngày.
 * Mỗi buổi T2–T7: 8 từ mới; Ngày 7: 8 từ nối + ôn cả tuần.
 * Ôn cách quãng: buổi cách đây 1, 3, 7, 14 ngày + từ đến hạn SRS + từ Reading sai gần đây.
 * ===================================================================== */
const LESSONS=[
 {so:1,dayOffset:0,title:'Đăng ký thành viên và đi lại',grammar:'Hiện tại đơn và hiện tại tiếp diễn',words:[
  ['membership','n','/ˈmem.bə.ʃɪp/','/ˈmem.bɚ.ʃɪp/','[n] tư cách thành viên, việc là hội viên',"I'd like to apply for membership of the sports centre."],
  ['discount','n','/ˈdɪs.kaʊnt/','/ˈdɪs.kaʊnt/','[n] khoản giảm giá','Students get a ten percent discount on all tickets.'],
  ['recommend','v','/ˌrek.əˈmend/','/ˌrek.əˈmend/','[v] giới thiệu, khuyên nên dùng hoặc nên làm','My friend recommended this gym to me.'],
  ['convenient','adj','/kənˈviː.ni.ənt/','/kənˈviː.njənt/','[adj] tiện lợi, thuận tiện','The night train is convenient because it arrives in the city centre.'],
  ['avoid','v','/əˈvɔɪd/','/əˈvɔɪd/','[v] tránh, né','Many young people try to avoid short flights.'],
  ['concern','n','/kənˈsɜːn/','/kənˈsɝːn/','[n] mối lo ngại, sự quan ngại','There is growing concern about air pollution in big cities.'],
  ['invest','v','/ɪnˈvest/','/ɪnˈvest/','[v] đầu tư','The company has invested in new trains.'],
  ['depend','v','/dɪˈpend/','/dɪˈpend/','[v] phụ thuộc, tùy thuộc (depend on)','The price depends on the season.']]},
 {so:2,dayOffset:1,title:'Công việc và học tập',grammar:'Quá khứ đơn',words:[
  ['career','n','/kəˈrɪər/','/kəˈrɪr/','[n] sự nghiệp','She wants to build a career in teaching.'],
  ['colleague','n','/ˈkɒl.iːɡ/','/ˈkɑː.liːɡ/','[n] đồng nghiệp','I had lunch with my colleagues yesterday.'],
  ['deadline','n','/ˈded.laɪn/','/ˈded.laɪn/','[n] hạn chót','I finished the report just before the deadline.'],
  ['flexible','adj','/ˈflek.sə.bəl/','/ˈflek.sə.bəl/','[adj] linh hoạt','Many companies now offer flexible working hours.'],
  ['pressure','n','/ˈpreʃ.ər/','/ˈpreʃ.ɚ/','[n] áp lực','Students are often under a lot of pressure before exams.'],
  ['achieve','v','/əˈtʃiːv/','/əˈtʃiːv/','[v] đạt được','She achieved her goal of winning a scholarship.'],
  ['skill','n','/skɪl/','/skɪl/','[n] kỹ năng','Communication is an important skill at work.'],
  ['balance','n','/ˈbæl.əns/','/ˈbæl.əns/','[n] sự cân bằng','It is hard to find a good balance between work and study.']]},
 {so:3,dayOffset:2,title:'Sức khỏe và lối sống',grammar:'Hiện tại hoàn thành và quá khứ đơn',words:[
  ['habit','n','/ˈhæb.ɪt/','/ˈhæb.ɪt/','[n] thói quen','Eating late at night is a bad habit.'],
  ['diet','n','/ˈdaɪ.ət/','/ˈdaɪ.ət/','[n] chế độ ăn uống','A healthy diet includes plenty of vegetables.'],
  ['regularly','adv','/ˈreɡ.jə.lə.li/','/ˈreɡ.jə.lɚ.li/','[adv] đều đặn, thường xuyên','I have exercised regularly since last year.'],
  ['reduce','v','/rɪˈdʒuːs/','/rɪˈduːs/','[v] giảm, làm giảm','Walking every day can reduce stress.'],
  ['benefit','n','/ˈben.ɪ.fɪt/','/ˈben.ə.fɪt/','[n] lợi ích','Regular exercise has many health benefits.'],
  ['affect','v','/əˈfekt/','/əˈfekt/','[v] ảnh hưởng đến','Lack of sleep can affect your concentration.'],
  ['harmful','adj','/ˈhɑːm.fəl/','/ˈhɑːrm.fəl/','[adj] có hại','Smoking is harmful to your health.'],
  ['maintain','v','/meɪnˈteɪn/','/meɪnˈteɪn/','[v] duy trì, giữ','It is important to maintain a healthy weight.']]},
 {so:4,dayOffset:3,title:'Thành phố và môi trường',grammar:'So sánh hơn và so sánh nhất',words:[
  ['environment','n','/ɪnˈvaɪ.rən.mənt/','/ɪnˈvaɪ.rən.mənt/','[n] môi trường','Cars and factories damage the environment.'],
  ['pollution','n','/pəˈluː.ʃən/','/pəˈluː.ʃən/','[n] sự ô nhiễm','Air pollution in Hanoi is worse in winter.'],
  ['congestion','n','/kənˈdʒes.tʃən/','/kənˈdʒes.tʃən/','[n] sự tắc nghẽn (giao thông)','Traffic congestion is a serious problem in big cities.'],
  ['sustainable','adj','/səˈsteɪ.nə.bəl/','/səˈsteɪ.nə.bəl/','[adj] bền vững','Cities need more sustainable forms of transport.'],
  ['resident','n','/ˈrez.ɪ.dənt/','/ˈrez.ə.dənt/','[n] cư dân','Local residents complained about the noise.'],
  ['crowded','adj','/ˈkraʊ.dɪd/','/ˈkraʊ.dɪd/','[adj] đông đúc','Buses are more crowded than they used to be.'],
  ['facility','n','/fəˈsɪl.ə.ti/','/fəˈsɪl.ə.t̬i/','[n] cơ sở vật chất, tiện ích (thường dùng số nhiều)','The city has excellent sports facilities.'],
  ['improve','v','/ɪmˈpruːv/','/ɪmˈpruːv/','[v] cải thiện','Public transport has improved a lot in recent years.']]},
 {so:5,dayOffset:4,title:'Công nghệ và truyền thông',grammar:'Câu điều kiện loại 0, 1, 2',words:[
  ['device','n','/dɪˈvaɪs/','/dɪˈvaɪs/','[n] thiết bị','Most teenagers use more than one device every day.'],
  ['access','n, v','/ˈæk.ses/','/ˈæk.ses/','[n] quyền truy cập, sự tiếp cận; [v] truy cập','Not everyone has access to the internet.'],
  ['rely','v','/rɪˈlaɪ/','/rɪˈlaɪ/','[v] dựa vào, phụ thuộc vào (rely on)','Many people rely on their phones for directions.'],
  ['communicate','v','/kəˈmjuː.nɪ.keɪt/','/kəˈmjuː.nə.keɪt/','[v] giao tiếp, liên lạc','We communicate with our family through video calls.'],
  ['addicted','adj','/əˈdɪk.tɪd/','/əˈdɪk.tɪd/','[adj] nghiện (addicted to)','If you are addicted to your phone, you will find it hard to focus.'],
  ['advantage','n','/ədˈvɑːn.tɪdʒ/','/ədˈvæn.t̬ɪdʒ/','[n] lợi thế, ưu điểm','One advantage of online learning is flexibility.'],
  ['drawback','n','/ˈdrɔː.bæk/','/ˈdrɑː.bæk/','[n] nhược điểm, hạn chế','The main drawback of social media is the loss of privacy.'],
  ['privacy','n','/ˈprɪv.ə.si/','/ˈpraɪ.və.si/','[n] sự riêng tư','If apps collected less data, our privacy would be safer.']]},
 {so:6,dayOffset:5,title:'Thời gian rảnh và sở thích',grammar:'V-ing hay to V',words:[
  ['leisure','n','/ˈleʒ.ər/','/ˈliː.ʒɚ/','[n] thời gian rảnh, sự thư giãn','What do you enjoy doing in your leisure time?'],
  ['entertainment','n','/ˌen.təˈteɪn.mənt/','/ˌen.t̬ɚˈteɪn.mənt/','[n] sự giải trí, chương trình giải trí','The city offers plenty of entertainment for young people.'],
  ['outdoor','adj','/ˌaʊtˈdɔːr/','/ˈaʊt.dɔːr/','[adj] ngoài trời','I prefer outdoor activities such as hiking.'],
  ['spare','adj','/speər/','/sper/','[adj] rảnh, dư ra (spare time)','I spend most of my spare time reading.'],
  ['prefer','v','/prɪˈfɜːr/','/prɪˈfɝː/','[v] thích hơn (prefer A to B)','I prefer swimming to running.'],
  ['involve','v','/ɪnˈvɒlv/','/ɪnˈvɑːlv/','[v] bao gồm, đòi hỏi (involve doing)','My job involves travelling a lot.'],
  ['encourage','v','/ɪnˈkʌr.ɪdʒ/','/ɪnˈkɝː.ɪdʒ/','[v] khuyến khích (encourage sb to do)','My parents encouraged me to take up a sport.'],
  ['physical','adj','/ˈfɪz.ɪ.kəl/','/ˈfɪz.ɪ.kəl/','[adj] (thuộc) thể chất','Physical activity is good for both body and mind.']]},
 {so:7,dayOffset:6,title:'Ôn tuần và kiểm tra nhỏ',grammar:'Mạo từ, danh từ đếm được và không đếm được',review:true,words:[
  ['however','adv','/haʊˈev.ər/','/haʊˈev.ɚ/','[adv] tuy nhiên','Online courses are cheap. However, they require self-discipline.'],
  ['therefore','adv','/ˈðeə.fɔːr/','/ˈðer.fɔːr/','[adv] vì vậy, do đó','The roads are crowded; therefore, many people use the metro.'],
  ['in addition','phr','/ɪn əˈdɪʃ.ən/','/ɪn əˈdɪʃ.ən/','[phr] ngoài ra, thêm vào đó','In addition, cycling is good for your health.'],
  ['for example','phr','/fər ɪɡˈzɑːm.pəl/','/fɚ ɪɡˈzæm.pəl/','[phr] ví dụ','Some sports, for example tennis, are expensive to play.'],
  ['although','conj','/ɔːlˈðəʊ/','/ɑːlˈðoʊ/','[conj] mặc dù','Although the city is crowded, it has many green spaces.'],
  ['whereas','conj','/weəˈræz/','/werˈæz/','[conj] trong khi (đối lập)','Rural areas are quiet, whereas cities are noisy.'],
  ['as a result','phr','/əz ə rɪˈzʌlt/','/əz ə rɪˈzʌlt/','[phr] do đó, kết quả là','Traffic has increased. As a result, the air is more polluted.'],
  ['on the other hand','phr','/ɒn ðə ˈʌð.ər ˌhænd/','/ɑːn ðə ˈʌð.ɚ ˌhænd/','[phr] mặt khác','On the other hand, working from home can feel lonely.']]}
];
const lessonSetId=L=>'preset-buoi-'+pad2(L.so);

/* Bộ từ của từng buổi được thêm vào kho có sẵn: tiến độ lưu và đồng bộ như các bộ khác */
const BASE_PRESET_SETS=buildPresetSets;
buildPresetSets=function(){return BASE_PRESET_SETS().concat(LESSONS.map(L=>({id:lessonSetId(L),preset:true,level:'',type:'session',topic:'',icon:'calendar',
 title:`Buổi ${pad2(L.so)} · ${L.title}`,category:'Buổi học',description:`Ngày ${L.so}/7 · ${L.grammar}`,bestMatchTime:null,
 cards:L.words.map(w=>normalizeCard({...W(...w),id:'p-buoi-'+pad2(L.so)+'-'+w[0].toLowerCase().replace(/\s+/g,'-')}))})));};
TYPE_LABEL.session='Buổi học';

Object.assign(app,{
 lessonSet(L){return this.sets.find(s=>s.id===lessonSetId(L));},
 ensureLessonCycle(){
  const today=vnToday();
  const prefs=this.data.prefs||(this.data.prefs={});
  const cyc=resolveLessonCycle(today,prefs.lessonStart,LESSONS.length);
  if(prefs.lessonStart!==cyc.start){
   prefs.lessonStart=cyc.start;
   this.save();
  }
  const scheduled=buildRollingSchedule(LESSONS,cyc.start);
  return{today,cyc,scheduled};
 },
 trackLessonStep(step){
  if(!this.data||!this.data.prefs)return;
  const today=vnToday();
  const map=this.data.prefs.lessonSteps=this.data.prefs.lessonSteps||{};
  const cur=map[today]||(map[today]={});
  if(!cur[step]){cur[step]=true;this.save();}
 },
 resetLessonCycle(){
  const today=vnToday();
  this.confirm('Bắt đầu chu kỳ 7 ngày mới?',`Đặt hôm nay (${fmtDay(today)}) làm Buổi 01 của chu kỳ 7 ngày mới? Tiến độ ghi nhớ SRS của bạn vẫn được giữ nguyên.`,()=>{
   this.data.prefs.lessonStart=today;
   this.data.prefs.lessonCycle=(this.data.prefs.lessonCycle||1)+1;
   const steps=this.data.prefs.lessonSteps=this.data.prefs.lessonSteps||{};
   steps[today]={};
   this.persist(true);
   this.renderLibrary();
   this.toast('Đã mở chu kỳ Sổ ôn 7 ngày mới từ hôm nay','success');
  });
 },
 readingMissedCards(){
  const terms=Array.isArray(this.data.prefs.readMissed)?this.data.prefs.readMissed:[];
  if(!terms.length)return[];
  const byTerm=new Map();
  this.allCards().forEach(c=>{const k=c.term.toLowerCase();if(!byTerm.has(k))byTerm.set(k,c);});
  return terms.map(t=>byTerm.get(t)).filter(Boolean).slice(0,8);
 },
 sessionPanelHtml(){
  const {today,cyc,scheduled}=this.ensureLessonCycle();
  const allCards=this.allCards();
  const {todayLesson:L,lessonReviews,dueCards}=computeCycleReviews(today,scheduled,allCards);
  const set=L&&this.lessonSet(L);
  const seen=set?set.cards.filter(c=>c.srs.seen).length:0;
  const steps=(this.data.prefs.lessonSteps&&this.data.prefs.lessonSteps[today])||{};
  const fcDone=!!(steps.fc||(set&&set.cards.length&&seen>=set.cards.length));
  const czDone=!!steps.cz;
  const spkDone=!!steps.spk;

  const reviews=lessonReviews.map(r=>{const s=this.lessonSet(r.lesson);return s?{g:r.g,R:r.lesson,s}:null;}).filter(Boolean);
  const readingMissed=this.readingMissedCards();
  const combinedRevIds=[...new Set([
   ...reviews.flatMap(r=>r.s.cards.map(c=>c.id)),
   ...dueCards.slice(0,16).map(c=>c.id),
   ...readingMissed.map(c=>c.id)
  ])];

  const week=scheduled.map(X=>{
   const s=this.lessonSet(X);
   const done=!!(s&&s.cards.length&&s.cards.every(c=>c.srs.seen));
   return{k:X.date,X,s,done};
  });

  const cycleLabel=this.data.prefs.lessonCycle>1?` · Chu kỳ ${this.data.prefs.lessonCycle}`:'';
  const head=L
   ?`<div class="ss-top-row"><p class="ss-kicker">Sổ ôn 7 ngày · Buổi hôm nay · ${esc(fmtDay(today))} · 15 phút${esc(cycleLabel)}</p><button type="button" class="ss-link text-xs" data-act="reset-lesson-cycle" title="Đặt hôm nay làm Buổi 01 của chu kỳ mới">Chu kỳ mới</button></div>
     <h2 class="ss-title">Buổi ${pad2(L.so)} · ${esc(L.title)}</h2>
     <p class="ss-sub">Ngữ pháp: ${esc(L.grammar)}</p>`
   :`<div class="ss-top-row"><p class="ss-kicker">Sổ ôn 7 ngày · ${esc(fmtDay(today))}</p><button type="button" class="ss-link text-xs" data-act="reset-lesson-cycle">Bắt đầu chu kỳ mới</button></div>`;

  const words=L&&set?`<div class="ss-words">${L.words.map(w=>`<span>${esc(w[0])}</span>`).join('')}</div>
   <div class="ss-steps" aria-label="Tiến độ 3 bước 15 phút hôm nay">
    <button type="button" class="ss-step${fcDone?' done':''}" data-act="open-set-mode" data-id="${esc(set.id)}" data-mode="flashcards">${fcDone?'✓':'1.'} Thẻ ghi nhớ (5p)</button>
    <button type="button" class="ss-step${czDone?' done':''}" data-act="open-set-mode" data-id="${esc(set.id)}" data-mode="cloze">${czDone?'✓':'2.'} Đục lỗ (5p)</button>
    <button type="button" class="ss-step${spkDone?' done':''}" data-act="open-set-mode" data-id="${esc(set.id)}" data-mode="speak">${spkDone?'✓':'3.'} Phát âm (5p)</button>
   </div>
   <div class="ss-actions"><button type="button" class="btn-primary" data-act="open-set" data-id="${esc(set.id)}">${L.review?'Học 8 từ nối hôm nay':'Học 8 từ mới hôm nay'}</button><span class="ss-note">${seen}/${set.cards.length} từ đã học · ${[fcDone,czDone,spkDone].filter(Boolean).length}/3 bước</span></div>`:'';

  const revParts=[];
  if(reviews.length)revParts.push(reviews.map(r=>`<button type="button" class="ss-link" data-act="open-set" data-id="${esc(r.s.id)}">Buổi ${pad2(r.R.so)}</button> <span>(${r.g} ngày)</span>`).join(' · '));
  if(dueCards.length)revParts.push(`<span>${dueCards.length} từ SRS đến hạn</span>`);
  if(readingMissed.length)revParts.push(`<span>${readingMissed.length} từ Reading gần đây</span>`);
  const rev=combinedRevIds.length
   ?`<div class="ss-review"><p class="ss-label">${L&&L.review?'Ôn tổng kết tuần':'Ôn đầu buổi (1·3·7·14 ngày)'}</p><p class="ss-rev-list">${revParts.join(' · ')}</p><button type="button" class="btn-soft" data-act="review-ids" data-ids="${esc(JSON.stringify(combinedRevIds))}" data-title="Ôn sổ 7 ngày hôm nay">Ôn ngay ${combinedRevIds.length} từ</button></div>`
   :`<div class="ss-review"><p class="ss-label">Ôn đầu buổi (1·3·7·14 ngày)</p><p class="ss-rev-list">Hôm nay là đầu chu kỳ — hoàn thành 8 từ mới để bắt đầu lịch nhắc cách quãng.</p></div>`;

  const strip=`<div class="ss-week">${week.map(d=>`<button type="button" class="ss-day${d.k===today?' on':''}${d.done?' done':''}" ${d.s?`data-act="open-set" data-id="${esc(d.s.id)}"`:'disabled'} title="${d.X?esc('Buổi '+pad2(d.X.so)+' · '+d.X.title):'Chưa có danh sách từ'}"><b>${esc(fmtDay(d.k).split(' ')[0])}</b><span>${esc(fmtDay(d.k).split(' ')[1])}</span><i>${d.X?pad2(d.X.so):'–'}</i></button>`).join('')}</div>`;

  const all=`<details class="ss-all"><summary>Tất cả 7 buổi trong chu kỳ (từ ${esc(fmtDay(cyc.start))})</summary><div class="ss-all-list">${scheduled.map(x=>{const s=this.lessonSet(x);if(!s)return'';const k=s.cards.filter(c=>c.srs.seen).length;return`<button type="button" class="ss-link" data-act="open-set" data-id="${esc(s.id)}">Buổi ${pad2(x.so)} · ${esc(x.title)}</button><span>${esc(fmtDay(x.date))} · ${k}/${s.cards.length}</span>`;}).join('')}</div></details>`;
  return`<section class="card ss-panel" id="rolling-notebook" aria-label="Sổ ôn 7 ngày động"><div class="ss-main"><div class="ss-left">${head}${words}</div>${rev}</div>${strip}${all}</section>`;
 }
});
/* "Khôi phục bộ có sẵn" chỉ áp dụng cho bộ A1→C2: tiến độ các buổi học được giữ */
const isSessionCard=id=>String(id).startsWith('p-buoi-');
const SESSION_BASE_RESTORE=app.restore;
app.restore=function(snap){const d=SESSION_BASE_RESTORE.apply(this,arguments);const prog=(snap&&snap.progress)||{};
 d.sets.forEach(s=>{if(s.type!=='session')return;s.cards.forEach(c=>{const p=prog[c.id];if(p&&isSessionCard(c.id))this.unpackP(c,p);});});return d;};
app.confirmResetPresets=function(){this.confirm('Khôi phục bộ từ có sẵn?','Các bộ A1→C2 sẽ trở về nội dung gốc và mất tiến độ học của các bộ đó. Học phần của bạn và tiến độ các buổi học được giữ nguyên.',()=>{
 const keep=this.sets.filter(s=>s.type==='session'),ids=new Set(keep.map(s=>s.id));const fresh=buildPresetSets().filter(s=>!ids.has(s.id));
 const now=Date.now();keep.forEach(s=>s.cards.forEach(c=>{if(c.srs.seen||c.pron.tries||c.srs.last)c.srs.last=Math.max(c.srs.last||0,now);}));
 this.data.sets=this.sets.filter(s=>!s.preset).concat(fresh,keep);this.data.presetResetAt=now;this.persist();this.renderLibrary();this.toast('Đã khôi phục bộ từ có sẵn','success');});};
const SESSION_BASE_LIBRARY=app.renderLibrary;
app.renderLibrary=function(){SESSION_BASE_LIBRARY.apply(this,arguments);const root=$('view-library')&&$('view-library').firstElementChild;if(!root)return;
 const wrap=document.createElement('div');wrap.innerHTML=this.sessionPanelHtml();const banner=root.querySelector(':scope > button.card');root.insertBefore(wrap.firstElementChild,banner?banner.nextSibling:root.firstChild);};

/* Khởi động ứng dụng sau khi tất cả module mở rộng đã nạp xong */
if(document.readyState==='loading'){window.addEventListener('DOMContentLoaded',()=>app.init());}else{app.init();}
