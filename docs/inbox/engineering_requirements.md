# Engineering Requirement Information

## Types of Requirements
When defining your project, you will eventually want to have a list of clear agreed on requirements for what you will accomplish. Often these take on the form of requirements describing system performance, but they can include other accomplishments and milestones. The following subsections describe in general some broad types of requirements.

### Customer/Marketing/Project Partner Requirements
These are requirements supplied by external stakeholders. They may be a bit vague using words like big, small, fast, or cheap. These words in and of themselves will require refinement and more specific definition. Saying something needs to be cheap is very different if you are a defense contractor instead of a non-profit shelter. Thinking about the stakeholder that sourced the requirement and their worldview will help you think of a more clear definition that your team can make into an engineering or project requirement. This hidden information is what an engineer needs to extract/define in order for a customer requirement to be made into an engineering requirement.

### System Requirements
System (Engineering) requirements talk about the performance of the system they project will create and will fall into many categories. Categories include (but are not limited to) economic, manufacturability, safety, reliability, functionality, user interaction, and timeline concerns. They are often derived directly from a requirement provided by the stakeholder but they can also be added solely based on the experience of the engineers and the best practices they employ. 

Engineering requirements use words like bigger than, smaller than, faster than, and cheaper than. These words require a reference to be included in the statement itself. A requirement that something must be bigger is not complete unless it is compared, for example, "X must be bigger than 4 inches." Engineering Requirements must meet 4 traits to be usable in the project design: Abstract, Traceable, Unambiguous, and Verifiable.

## Project Requirements
A project requirement is a requirement that has been defined to be unambiguous, traceable, abstract, and verifiable but is about something in the project, not just the function of the final system. Project requirements need to be clearly based on a customer/market/stakeholder need. Project requirements could include things like "Every team member will produce a 3 page report about the system." or "A user guide must be written that 9 out of 10 readers report is sufficient." Project requirements may also have deadlines associated with them. In this case they become milestones as well. For example, "The draft of the final system must pass at least half of the system requirements by March 1st."

## Constraints
A constraint is something that is required but does not have a way to be improved. It is often directly imposed by the customer or other stakeholder. It is something that either is or is not rather than something that can be tested and refined to be 'better' or 'closer.' For example, a project might have the constraint that 'it must run on Android OS.' There is no room here to change. Even if a better design was found that met all other criteria but did not run on Android OS, that design would be rejected because of the constraint imposed. (Realistically the design team would talk with the customer and likely get this requirement changed) This makes the choice to include constraints something that should be made cautiously. There are often good reasons for constraints however.

## Making Good Requirements
Establishing agreed on and clear requirements is the goal when creating Project and Engineering Requirement (ERs). These requirements need to be understood in the same way by all stakeholders and the team to avoid confusion later in the project. To ensure that requirements are clear all requirements need to be inspected that they are unambiguous, abstract, traceable, and verifiable.  These four traits of a good requirement are established in the IEEE Std. 1233-1998 (must be on OSU network to access, use a VPN if remote). Please review the standard for more details as needed.

###
### Abstract Requirements
In the context of system ERs, abstract refers to how an ER should describe what a system can do, not how it does it. For example, allowing an ER to dictate that a system must use an 802.11 wireless network prevents the use of an 802.15 network without a change to the ER. This might not be an issue in many cases, but all of the stakeholders need to be in the loop (time spent communicating) and there is the risk that one of the stakeholders has put in a lot of resources expecting an 802.11 solution (maybe they purchased several routers and support hardware already).
 
When agreeing on ERs, it is better instead to focus on only what is needed by the system. Continuing the above example, having an ER about the distance (such as 100 feet) that the communication must work over is better than an ER about how it will be done. This allows for flexibility. It is possible that the system must use 802.11, but this is an example of a constraint, not an ER.

### Traceable Requirements
Requirements are considered traceable if it is clear why the requirement exists. For example, having a volume requirement (such as 27 cubic inches) may only exist because one of the stakeholders required the project to be 'small'. Knowing where an ER comes from allows the team to quickly communicate when an ER needs to change as well as gives a better understanding of why an ER exists.

### Unambiguous Requirements
Unambiguous requirements are those that can be shown to be completed without any stakeholders being able to disagree. For example an ER that a system can transmit long distances is up to interpretation by stakeholders. A better option would be to work towards an agreement on a requirement like the system can transmit at least 100'. Notice the use of a specific numerical and measurable value. This helps to prevent misunderstandings among stakeholders.

### Verifiable Requirements
In conjunction with a requirement being unambiguous, requirements need to be verifiable. By definition, a verifiable requirement is proveable. Technically this is true of any number, but if you take into account constraints like time and money, some requirements that might be unambiguous might not be verifiable. For example, having a requirement that the system will operate without error for 9 months requires testing for 9 months to prove it. This might not fit the time scale of your project. A rocket electronics with the requirement that the system must work at 30,000' must be tested at 30,000' to be proven. A requirement where the system must work at a pressure of 226 mmHg or less and a temperature of -46.64C or lower are valid substitutes: These are the properties of the environment at 30,000'. However, written this way, they can be tested on the ground. 

## Engineering Requirement Categories
Using requirements to define project scope can be challenging due to the unique aspects of any project. One approach that can be helpful is to consider requirements by category as they apply to the project. A valuable resource for these categories is the  IEEE Std. 1233-1998 (Must be on OSU network to access. Use a VPN if remote). This document details one example of a process for creating engineering requirements based on project needs. While the document focuses on software development, the standard is extensible to many other disciplines.
To help in the first time creation of requirements, the rest of this section will explore some categories of requirements and give some common examples of requirements in each that are suitable for ECE Design courses. It is important to note that a single requirement might fall under multiple categories so these category placements are not mutually exclusive.

## Performance Category
The performance category describes the quality of the system. It encompasses measurements of accuracy, precision, repeatability, range, etc… Requirements in this category use numbers for comparison, and are proven through testing and measurements. Here is an example:

The system will measure acceleration in 3 axes from at least -2G to 2G with an accuracy of 5% or .05G, whichever is greater.

"will measure acceleration in 3 axis from -2G to 2G": This is what the system can do. Alone, this would be an example of a requirement from the “functional” category with a specified minimum range.
"with an accuracy of 5% or .05G, whichever is greater": This is the quality metric and why this is in the performance category. Notice how there is both a percentage and a fixed number. Remember, that 5% error on a very small number would need a very sensitive instrument to measure hence the lower threshold of .05G.

### Project Category
Requirements in the project category specify how the project will be done. They don't usually relate to the final system that is to be built, but instead define intermediate milestones or associated tasks. Project requirements still meet the 4 traits of a good engineering requirement. Here is an example:

The project will have a final user guide completed by the 1st of December that the project partner has approved.

"will have a final user guide": This is the action that needs to be performed. Notice that this is not about the system per se but is instead about something that needs to be completed for the project (not system) to be considered a success.
"completed by the 1st of december": This specifies the deadline. If this requirement is not completed by the deadline specified, the requirement as a whole would be considered unmet.
"the project partner has approved": This is the quality metric. This requires that the project partner approves the quality of work. It places the verification pass condition into the hands of "an expert who certifies the work quality." This approach can be used as a quality metric for other requirements if it makes sense.

### Functional Category
The functional category describes functions that the system will be able to do. Requirements in this category typically describe the input conditions that produce the listed output conditions. Here is an example:

The system will allow for users to calibrate, take measurements, and calculate averages.

"allow for users to calibrate, take measurements, and calculate averages":  This is a specific list of functions/abilities the system will have. In this case these functions are described as being available to the user.

### Usability Category
This category of requirements pertains to the system and its interaction with a user or class of users. Requirements in this area typically explain what the user can do to or with the system and what the user can get from the system. The user could be defined as an individual, but is most often classified into a user type. User types include (but are not limited to) the general public, administrators, end-users, and designers. The classifications considered should be specific to the system being built. Here is an example:

9 out of 10 senior students can operate the system without instruction in under 1 minute.

"9 out of 10 senior students": This metric creates a pass condition of 90% of the user group. THe threshold can be variable, but for OSU design courses, all tests involving users must be 90% or higher. "Senior students" is an example of the classification of the user group. This by itself might be considered ambiguous but in context to the rest of the ER and the project it may be more clear. As always, avoid ambiguity as much as possible when writing requirements.
"can operate the system": This is what the user group is able to do with the system. Similar to the user classification in this requirement, the term 'operate' might be ambiguous as most systems have many different operations that they can do. 
"without instruction in under 1 minute.": This is a quality metric and a qualifier. This reduces the range of what is considered to be acceptable when creating a testing process. 

### Reliability/Availability Category
Requirements in this category reflect the system's ability to survive long term use and damage or to be available for use by users or connected systems. Requirements from this category can be challenging to meet because engineers need to find ways to verify them without testing for long periods or damaging the system. Here is an example:

The system will operate for 9 months without a failure.

"will operate": This is the action that needs to be performed. The term 'operate' might be ambiguous as most systems have many different operations that they can do. 
"for 9 months": This specifies the duration that the eventual verification needs to meet. Leaving the system running for 9 months is likely impractical for a project, so identifying methods to accelerate this testing is necessary.
"without a failure": This is the quality metric. The definition of failure would need to be clearly defined among all stakeholders.
4.6 Economic Category
Economic requirements are requirements that list a cost. This can be development cost, cost per unit for production, or something else that can be clearly listed in currency. This category is only used in the ECE design courses if the system will eventually go to production. Here is an example:

The system will cost no more than $15 to produce in quantities of 1000 or more units.

"cost no more than $15 to produce": This is the quality metric. Notice the term produce is not parts alone but would include labor, assembly, etc...
"in quantities of 1000 or more units": This is the qualifier noting that only in volume pricing of 1000 units or greater would the cost be expected to be $15 or less.

### Energy Category
Energy requirements specify how the system will use energy. Most often these take on the form of a battery life, per operation energy use, or average energy consumption. Here is an example:

The system will consume no more than 10W averaged over an hour of use.

"consume no more than 10W": This is the quality metric. Recall that the unit Watts is a measure of work done equivalent to 1 joule per second.
"averaged over an hour of use":  This part of the requirement accounts for variations in energy usage over the operation of the system. This is useful for systems that have sleep modes or periods where energy use is higher or lower than average.


### Environmental Category
Requirements in the environmental category focus on the impact of the system on the environment. Here is an example:

The system will be composed of at least 50% modular components that will be repairable and/or reusable in similar products.

"Composed of at least 50% modular components": This is the description of the task making this requirement unambiguous.
"Repairable and/or reusable":  This is the quality metric that makes this requirement verifiable.

### Health and Safety Category
Health and safety requirements address concerns around harmful actions by the system during normal or abnormal operation. Such requirements indicate both things that are prevented as well as what happens in the event of malfunctions. Here is an example:

The system will stop all motion within 100ms of an object over 2" in profile entering the combustion chamber.

"stop all motion within 100ms": This is the description of the action to be taken with a clear number that can be tested against (verified).
"of an object over 2" in profile entering the combustion chamber":  This is a qualifier for detection as well as the action causing a safety need.
4.10 Manufacturability Category
Requirements in this category help to keep the system such that it can be produced repeatedly, at a low cost, or with guidelines for waste. Here is an example:

The project will have a failure rate of completed boards of no more than 10%

"a failure rate of completed boards": Failure rate is likely an ambiguous term but if it is understood by everyone, it could be sufficient.
"of no more than 10%":  This is the quality metric that can be tested against.

## “Design For” Methodologies
When doing engineering design at all levels, including top-down system architecture and low-level implementation, there are often design choices to be made that go beyond the question of “will it function” because you, as a design engineer, must take into account more than simple/basic functionality. Choosing a specific resistor is influenced by concerns like cost, the needs of the board assembly house, the time it might take to get the parts in hand, and the environmental conditions where the final system is to be used. The “design for” (DF) methodology has developed as a means to accommodate these needs. This section discusses some DF areas and includes examples of how that could impact a prototype design.

### Design for Manufacturability (DFM)
Design for Manufacturability (or just Manufacture) considers how the system will be produced. Consideration for the volume of production (low/high), the location of manufacturing, availability of production processes, and component availability come into play here. For example, many of the components available in the US may not be available in China for lower volume production. Manufacturers may have access to lower cost subsystems that are not available to the designer. DFM includes component selection that reduces assembly cost and improves reliability. For example, in many cases based on labor costs it may be less expensive to rely on hand assembly (using larger format components) rather than high precision automated assembly.

### Design for Test (DFT)
Design for Test takes testing (and repair) into account. Early stage prototypes should take into account a need for testing and troubleshooting. Based on the value of a system, DFT is also important for in the field repairs and upgrades. Equipment that is very expensive to install or replace will often spend significant resources on ensuring the system can be field repaired. For example, a very expensive system might use common format interconnects to allow for quick swapping of components. Including debug connections and testing points is another common practice for DFT design.

### Design for Reliability 
Design for Reliability (see Reliability Engineering) is important for life support and mission critical designs. A subset of this design philosophy is Fault Tolerant Design where the designers assume the system will fail and try to design the system to handle the failure gracefully. For example, space applications will often have redundant hardware that compares results in real time. If two pieces of identical hardware running the same process return different results the fault is detected and a recovery process can be implemented. Component selection to support long life and wide environmental conditions also can support reliability. This can be found by looking at automotive and military spec components.

### Design for Reuse
Design for Reuse is a less common design methodology and is tied partially to Design for Manufacturing. In the Design for Reuse methodology the system is designed in such a way that pieces can be easily reassembled or reused in other systems or modalities. This is very common in power supply design where voltages tend to fall into several nominal ranges (3.3V, 5V, etc…). Well defined interfaces allow for elements of the design to be easily reused. Care is often taken in the design to ensure the system components can work in as broad a range of conditions as possible to help increase the reuse potential. 
