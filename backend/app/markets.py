from app import current as s


def expand(add, evidence):
    add(s.regions,"Saskatchewan",country="CA",name="Saskatchewan")
    add(s.locations,"Regina",region="Saskatchewan",metro="Regina",accuracy="Metro")
    add(s.locations,"Beauharnois",region="Quebec",metro="Montreal",city="Beauharnois",accuracy="City")
    add(s.projects,"SHERWOOD",name="Bell AI Fabric Sherwood",location="Regina")
    add(s.projects,"GOOG-BEA",name="Google Beauharnois proposal",location="Beauharnois")
    add(s.projects,"ROG-CAL",name="Rogers Calgary flagship",location="Calgary")
    add(s.projects,"EPIC-WPG",name="MTS EPIC Winnipeg",location="Winnipeg")
    evidence("SHERWOOD","bell","Bell announced a 300 MW development in the Rural Municipality of Sherwood, near Regina.",
             "Developer",["Bell Canada"],"Project announcement","Announced")
    add(s.capacity,"SHERWOOD-bell",claim="SHERWOOD-bell",mw=300,basis="Unspecified",scope="Planned")
    evidence("SHERWOOD","early","Bell identified Hipperson and seven other early-phase participants.",
             "Construction manager",["Hipperson Construction"],"Contractor appointment")
    evidence("SHERWOOD","bird","Bell selected Bird as lead construction partner and Alton Tangedal as architect of record.",
             "Lead construction contractor",["Bird Construction"],"Contractor appointment")
    for source,company,role in [
        ("early","Maxie’s Excavating","Earthworks contractor"),
        ("early","Behlen Industries","Building supplier"),
        ("early","Soletanche Bachy Canada","Piling contractor"),
        ("early","Ardel Steel","Rebar supplier"),
        ("early","Amrize","Concrete supplier"),
        ("early","Red Pelican","Energy code consultant"),
        ("early","WaterMark Consulting","Environmental consultant"),
        ("bird","Alton Tangedal Architect Ltd.","Architect of record")]:
        add(s.companies,company,name=company)
        add(s.roles,role,name=role)
        add(s.partners,"SHERWOOD-"+company,claim="SHERWOOD-"+source,company=company,role=role)
    evidence("SHERWOOD","sk","The province reported active construction and regional participation in the Sherwood build.",
             "Developer",["Bell Canada"],"Construction update","Under construction")
    evidence("GOOG-BEA","google","Google described a possible future site in Beauharnois. The proposal was conditional.",
             "Developer",["Google"],"Proposal","Proposed")
    evidence("ROG-CAL","rogers","Rogers reported opening its Calgary flagship facility.",
             "Operator",["Rogers"],"Opening announcement","Operational")
    evidence("EPIC-WPG","epic","MTS announced groundbreaking in Winnipeg and identified Ehvert as designer and construction manager.",
             "Developer",["MTS Allstream"],"Groundbreaking", "Unknown")
    add(s.companies,"Ehvert Mission Critical",name="Ehvert Mission Critical")
    add(s.partners,"EPIC-manager",claim="EPIC-WPG-epic",company="Ehvert Mission Critical",role="Construction manager")
