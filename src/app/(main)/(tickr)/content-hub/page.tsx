// "use client"
// import React from 'react'
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import {
//   Select,
//   SelectTrigger,
//   SelectValue,
//   SelectContent,
//   SelectItem,
// } from "@/components/ui/select";
// import { Search } from "lucide-react";
// import { useRouter } from "next/navigation";

import { RefreshCcw } from "lucide-react";

// function page() {
//   const router = useRouter();

//   return (
//     <div className='bg-grey-700 p-4'>
//       <div className='w-full bg-white max-w-full gap-2 rounded dark:bg-gray-900 p-2'>
//         <div className="flex justify-between items-center">
//           <div className='rounded p-2 min-h-0 min-w-0 w-full'>
//             <h1 className="text-lg font-semibold dark:text-white">Content Hub</h1>
//             <p className='dark:text-white'>Browse and share approved content across your social networks.</p>
//           </div>
//           <Button type="submit" className="bg-primary text-white " onClick={() => router.push("/tickr/validate-creative")}>
//             Validate New Creative
//           </Button>

//         </div>
//         <div className='grid md:grid-cols-3 grid-cols-1 mt-6'>
//           <div className='rounded p-2 min-h-0 min-w-0 w-full'>
//             <Input
//               placeholder="Search Content..."
//               className='text-subBody'
//             />
//           </div>
//           <div className='rounded p-2 min-h-0 min-w-0 w-full'>
//             <Select defaultValue="content">
//               <SelectTrigger className="w-full">
//                 <SelectValue placeholder="Select type" />
//               </SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="content">All Content</SelectItem>
//                 <SelectItem value="blog">Blog</SelectItem>
//                 <SelectItem value="image">Image</SelectItem>
//                 <SelectItem value="video">Video</SelectItem>
//               </SelectContent>
//             </Select>
//           </div>
//           <div className='rounded p-2 min-h-0 min-w-0 w-full'>
//             <Select defaultValue="content">
//               <SelectTrigger className="w-full">
//                 <SelectValue placeholder="Most Recent" />
//               </SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="content">Most Recent</SelectItem>
//                 <SelectItem value="blog">Most Liked</SelectItem>
//                 <SelectItem value="image">Most Shared</SelectItem>
//                 <SelectItem value="video">Most Downloaded</SelectItem>
//               </SelectContent>
//             </Select>
//           </div>
//         </div>
//       </div>

//       <div>
//         <div className="flex justify-center items-center h-[60vh]">
//           <div className="text-center space-y-3">
//             <Search className="mx-auto text-fuchsia-600" />
//             <h1 className="text-lg font-semibold dark:text-white">No Content Found</h1>
//             <p className="text-gray-600">Try adjusting your search or filter criteria</p>
//             <Button type="submit" className="bg-primary text-white">
//               Clear All Filters
//             </Button>
//           </div>
//         </div>
//       </div>
//     </div>

//   )
// }

// export default page
function ContentHubPage() {
  return (
    <div>
      <h1>Content Hub</h1>
    </div>
  )
}

export default ContentHubPage;