const fs = require('node:fs');
const vm = require('node:vm');
const mongoose = require('mongoose');
(async () => {
 const source = fs.readFileSync('src/components/home/CategoryShowcase.js', 'utf8');
 const array = source.slice(source.indexOf('const imageDefaults = [') + 'const imageDefaults = '.length, source.indexOf('\nconst fade'));
 const items = vm.runInNewContext(array, { PRODUCT_CATEGORIES: { planners: {href:'/shop/planners'}, notebooks:{href:'/shop/notebooks'}, 'personalised-stationery':{href:'/shop/personalised-stationery'}, 'gift-sets':{href:'/shop/gift-sets'} } });
 await mongoose.connect(process.env.MONGODB_URI, {family:4,serverSelectionTimeoutMS:10000});
 const categories = mongoose.connection.collection('categories');
 for (const [index,item] of items.entries()) {
  const slugs = item.id === 'planners' ? ['planners','2027-year-planners'] : item.id === 'corporate' ? ['corporate','corporate-gifting'] : [item.id];
  const matches = await categories.find({$or:[{slug:{$in:slugs}},{name:item.name}]}).toArray();
  if(matches.length > 1) throw new Error('Ambiguous category: ' + item.name);
  const existing = matches[0];
  await categories.updateOne(existing ? {_id:existing._id} : {slug:slugs.at(-1)}, {$set:{name:item.name,description:item.text,order:index+1,isFeatured:true,isActive:true,updatedAt:new Date()},$setOnInsert:{slug:slugs.at(-1),createdAt:new Date(),image:{url:'',publicId:''}}}, {upsert:true});
  console.log(item.name + ': saved description, featured, order ' + (index+1));
 }
 await mongoose.disconnect();
})().catch(error => { console.error(error.message); process.exitCode=1; mongoose.disconnect(); });
