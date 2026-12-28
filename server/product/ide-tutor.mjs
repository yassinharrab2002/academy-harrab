// Offline rule-based hints. No AI model, source upload, answer generation or evaluation.
export const tutorRules=Object.freeze({
 SyntaxError:[['Check the line marked in the traceback, and the line immediately before it.','راجع السطر المشار إليه في تتبع الخطأ والسطر الذي يسبقه مباشرة.'],['Look for unmatched quotes or parentheses, a missing colon, or an invalid operator.','ابحث عن علامات اقتباس أو أقواس غير متطابقة أو نقطتين مفقودتين أو عامل غير صالح.']],
 IndentationError:[['Compare the indentation of lines inside the same block.','قارن المسافات البادئة للأسطر داخل الكتلة نفسها.'],['Use four spaces per level, and avoid mixing tabs and spaces.','استخدم أربع مسافات لكل مستوى وتجنب الخلط بين التبويب والمسافات.']],
 NameError:[['Find the name reported by Python. Was it defined before this line executed?','ابحث عن الاسم الذي أبلغ عنه بايثون. هل تم تعريفه قبل تنفيذ هذا السطر؟'],['Check spelling, capitalization, imports and local versus global scope.','راجع التهجئة والحروف الكبيرة والاستيراد والنطاق المحلي مقابل العام.']],
 TypeError:[['Check the types of the values passed to the operation or function.','تحقق من أنواع القيم الممررة إلى العملية أو الدالة.'],['Try printing type(value) for the values involved, then review expected argument types.','جرّب طباعة type(value) للقيم المعنية ثم راجع أنواع الوسائط المطلوبة.']],
 ValueError:[['The type may be valid but the content or range is invalid.','قد يكون النوع صالحًا لكن المحتوى أو النطاق غير صالح.'],['Inspect the input immediately before conversion or validation. Test a boundary case.','افحص القيمة قبل التحويل أو التحقق مباشرة. اختبر حالة حدية.']],
 IndexError:[['The index must be inside the sequence. Compare it with len(sequence).','يجب أن يكون الفهرس داخل التسلسل. قارنه مع len(sequence).'],['Remember that indexing starts at zero. Check the empty-sequence case.','تذكر أن الفهرسة تبدأ من الصفر. تحقق من حالة التسلسل الفارغ.']],
 KeyError:[['Check whether the dictionary contains the requested key.','تحقق مما إذا كان القاموس يحتوي على المفتاح المطلوب.'],['Review the keys or use an explicit membership test before lookup.','راجع المفاتيح أو استخدم اختبار العضوية الصريح قبل البحث.']],
 ZeroDivisionError:[['Identify the denominator and test whether it can become zero.','حدد المقام واختبر ما إذا كان يمكن أن يصبح صفرًا.'],['Handle the zero case before dividing; decide which result or error is appropriate.','عالج حالة الصفر قبل القسمة وحدد النتيجة أو الخطأ المناسب.']],
 ModuleNotFoundError:[['Check the module name and whether it is part of the available standard library or one of your project files.','راجع اسم الوحدة وتأكد أنها ضمن المكتبة القياسية المتاحة أو ملفات مشروعك.'],['For a local module, check its file name and import statement. Remote installation is disabled in this lab.','للوحدة المحلية راجع اسم الملف وتعليمة الاستيراد. تثبيت الحزم عن بُعد معطل في هذا المختبر.']],
 ImportError:[['Check whether the requested name is actually defined in the module.','تحقق من أن الاسم المطلوب معرف فعلًا في الوحدة.'],['Look for circular imports or two files with confusingly similar names.','ابحث عن الاستيراد الدائري أو الملفات ذات الأسماء المتشابهة.']],
 AssertionError:[['Compare the expected result with the actual result one input at a time.','قارن النتيجة المتوقعة بالنتيجة الفعلية لكل إدخال على حدة.'],['Test the smallest input that reproduces the failure, then inspect intermediate values.','اختبر أصغر إدخال يعيد إنتاج الخطأ ثم افحص القيم الوسيطة.']],
 Timeout:[['Execution exceeded the time limit. Check loops and recursion.','تجاوز التنفيذ الوقت المسموح. راجع الحلقات والاستدعاء الذاتي.'],['Use a smaller input and ensure each loop iteration can make progress toward its stopping condition.','استخدم إدخالًا أصغر وتأكد أن كل تكرار يقترب من شرط التوقف.']],
 Success:[['Try an empty input or a boundary value to see whether your solution behaves consistently.','جرّب إدخالًا فارغًا أو قيمة حدية للتحقق من ثبات سلوك الحل.'],['Add one test for a typical case and one for an unusual case.','أضف اختبارًا لحالة عادية وآخر لحالة غير مألوفة.']],
 Generic:[['Read the final line of the traceback and locate the first error in your own file.','اقرأ السطر الأخير من تتبع الخطأ وحدد أول خطأ في ملفك.'],['Reduce the code to a small reproducible example. Inspect values before each operation.','اختصر الكود إلى مثال صغير يعيد إنتاج الخطأ. افحص القيم قبل كل عملية.']]
});
export function selectTutorRule(output,ok,timedOut,rules){
 if(timedOut)return 'Timeout';if(ok)return 'Success';
 const s=typeof output==='string'?output.slice(-16000):'';
 const matches=s.match(/(?:SyntaxError|IndentationError|TabError|NameError|UnboundLocalError|TypeError|ValueError|IndexError|KeyError|ZeroDivisionError|ModuleNotFoundError|ImportError|AssertionError):/g)||[];
 const last=matches.at(-1)?.slice(0,-1);if(last==='TabError')return 'IndentationError';if(last==='UnboundLocalError')return 'NameError';if(last&&Object.hasOwn(rules,last))return last;
 if(/FAILED\s*\(failures=/.test(s))return 'AssertionError';
 return 'Generic';
}
