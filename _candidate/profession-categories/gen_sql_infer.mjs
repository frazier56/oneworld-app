// Generates the SQL helper functions from the client's own category table (single source of truth).
import fs from "fs";
const src=fs.readFileSync(process.argv[2],"utf8");
const {owPCats,owPCNorm}=new Function(src+";return{owPCats,owPCNorm}")();
const q=s=>"'"+String(s).replace(/'/g,"''")+"'";
// translate map: every Latin letter (U+00C0..U+024F) whose JS normalisation is a single ASCII letter
const from=[],to=[];
for(let cp=0xC0;cp<=0x24F;cp++){const c=String.fromCodePoint(cp);const r=c.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");if(r!==c&&r.length===1&&/[a-z]/.test(r)){from.push(c);to.push(r)}}
if(from.length!==to.length)throw new Error("map length");
const rows=[];let ord=0;
for(const k of owPCats){if(k[0]==="other")continue;for(const r of(k[3]+","+k[1]+","+k[2]).split(",")){if(r){const n=owPCNorm(r);if(n)rows.push(`(${++ord},${q(k[0])},${q(n)})`)}}}
const out=`-- GENERATED from the client category table (client_snippet.js owPCats / owPCNorm) by gen_sql_infer.mjs. Do not edit by hand.
create or replace function public.profession_norm(t text) returns text language sql immutable set search_path = public as $$
  select regexp_replace(regexp_replace(translate(lower(coalesce(t, '')), ${q(from.join(""))}, ${q(to.join(""))}), E'[\\\\u0300-\\\\u036f]', '', 'g'), E'^\\\\s+|\\\\s+$', '', 'g')
$$;
create or replace function public.profession_category_infer(t text) returns text language sql immutable set search_path = public as $$
  select k.slug from (values
    ${rows.join(",\n    ")}
  ) as k(ord, slug, term)
  where public.profession_norm(t) <> '' and k.term = public.profession_norm(t)
  order by k.ord limit 1
$$;
`;
fs.writeFileSync(process.argv[3],out);console.error("map chars:",from.length,"terms:",rows.length);
