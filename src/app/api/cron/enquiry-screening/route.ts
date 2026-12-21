import { refreshGooglePilot } from "@/lib/google-ads-pilot";
import { timingSafeEqual } from "node:crypto";
import { runQualifiedConversions } from "@/lib/qualified-conversions";
import { runEnquiryInternalNotifications } from "@/lib/enquiry-notifications";
import { runDueEnquiryScreening, screeningEnabled } from "@/lib/enquiry-screening";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=120;
export async function GET(request:Request) {
  const secret=process.env.CRON_SECRET;
  const received=request.headers.get("authorization")||"";
  const expected=secret?"Bearer "+secret:"";
  if(!secret||Buffer.byteLength(received)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(received),Buffer.from(expected)))return Response.json({error:"Unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}});
  if(!screeningEnabled()&&process.env.ENQUIRY_SCREENING_DRAIN!=="true")return Response.json({disabled:true},{headers:{"Cache-Control":"no-store"}});
  try{
    const result=await runDueEnquiryScreening();
    let internalNotifications={sent:0};
    try{internalNotifications=await runEnquiryInternalNotifications();}catch{console.error("[enquiry-internal] worker unavailable");}
    let qualifiedConversions={discovered:0,submitted:0,configured:false};
    try{qualifiedConversions=await runQualifiedConversions();}catch{console.error("[qualified-conversions] worker unavailable");}
    if(process.env.QUALIFIED_LEAD_CONVERSIONS_ENABLED==="true"){
      try{await refreshGooglePilot();}catch{console.error("[ads-pilot] candidate refresh failed");}
    }
    return Response.json({...result,internalNotifications,qualifiedConversions},{headers:{"Cache-Control":"no-store"}});
  }
  catch{console.error("[enquiry-screening] scheduled worker unavailable");return Response.json({error:"Worker unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});}
}
